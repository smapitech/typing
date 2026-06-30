const $ = id => document.getElementById(id);

const curriculum = [
  {id:1,title:"Keyboard Discovery",icon:"⌨️",desc:"Find home-row keys, Spacebar, Enter, and Backspace.",targets:["A","S","D","F","J","K","L"," ","ENTER","BACKSPACE"],game:"treasure"},
  {id:2,title:"First Letter Groups",icon:"🔤",desc:"Practise the full alphabet in friendly groups.",targets:["A","S","D","F","J","K","L","G","H","Q","W","E","R","T","Y","U","I","O","P","Z","X","C","V","B","N","M"],game:"balloon"},
  {id:3,title:"Lowercase Letters",icon:"🔡",desc:"Match and type lowercase letters.",targets:"abcdefghijklmnopqrstuvwxyz".split(""),game:"falling"},
  {id:4,title:"Two-Letter Words",icon:"🧩",desc:"Type short combinations such as am, go, and up.",targets:["am","an","at","as","be","go","he","hi","in","is","it","me","my","no","of","on","or","to","up","us","we"],game:"word"},
  {id:5,title:"Three-Letter Words",icon:"🐶",desc:"Type easy words with pictures and sounds.",targets:["cat","dog","sun","mum","dad","boy","red","car","bus","cup","pen","bag","hat","bed","run","sit","big","one","two","six"],game:"word"},
  {id:6,title:"Four-Letter Words",icon:"🌳",desc:"Build confidence with longer child-friendly words.",targets:["fish","bird","ball","book","tree","rain","star","moon","milk","hand","foot","frog","duck","lion","bear","ship","home","play","game","code"],game:"word"},
  {id:7,title:"Longer Words",icon:"🚀",desc:"Practise words like apple, rabbit, and keyboard.",targets:["apple","house","water","green","smile","happy","mouse","bread","chair","table","plant","train","plane","pencil","orange","purple","monkey","rabbit","rocket","garden","typing","coding","laptop","screen","keyboard"],game:"word"},
  {id:8,title:"Numbers",icon:"🔢",desc:"Type numbers and simple number groups.",targets:["1","2","3","4","5","6","7","8","9","0","10","12","20","123","456"],game:"falling"},
  {id:9,title:"Simple Sentences",icon:"💬",desc:"Type short sentences and use Backspace to correct.",targets:["I am six.","I can type.","I like cats.","My name is Sam.","The sun is hot.","The dog can run.","I love my mum.","This is my book.","I can code.","We play a game."],game:"sentence"},
  {id:10,title:"Coding Keys",icon:"🛠️",desc:"Find coding symbols on the keyboard.",targets:["<",">","/","=","(",")","[","]","{","}","\"",":",";",".",",","!"],game:"treasure"},
  {id:11,title:"Mini HTML",icon:"🌐",desc:"Type tiny HTML and see the result.",targets:["<h1>Hello</h1>","<p>I can type</p>","<button>Click Me</button>","<h2>My Name</h2>","<p>I like coding</p>"],game:"code"},
  {id:12,title:"Mini JavaScript",icon:"💻",desc:"Type small JavaScript instructions.",targets:['alert("Hello");','let name = "Sam";','let age = 6;','console.log("Hi");','document.body.style.backgroundColor = "red";'],game:"code"}
];

const state = {
  player: localStorage.getItem("kta_player") || "",
  speed: localStorage.getItem("kta_speed") || "slow",
  sound: localStorage.getItem("kta_sound") !== "off",
  progress: JSON.parse(localStorage.getItem("kta_progress") || '{"unlocked":1,"levels":{}}'),
  sessions: JSON.parse(localStorage.getItem("kta_sessions") || "[]"),
  currentStage: null,
  score:0,
  attempts:0,
  correct:0,
  charsTyped:0,
  startTime:null,
  activeStart:null,
  pauseMs:0,
  index:0,
  cleanup:[]
};

$("playerName").value = state.player;
$("speedMode").value = state.speed;
$("soundBtn").textContent = state.sound ? "🔊" : "🔇";

$("playerName").addEventListener("input",e=>{
  state.player=e.target.value.trim();
  localStorage.setItem("kta_player",state.player);
});
$("speedMode").addEventListener("change",e=>{
  state.speed=e.target.value;
  localStorage.setItem("kta_speed",state.speed);
});
$("soundBtn").addEventListener("click",()=>{
  state.sound=!state.sound;
  localStorage.setItem("kta_sound",state.sound?"on":"off");
  $("soundBtn").textContent=state.sound?"🔊":"🔇";
  successSound();
});
$("homeBtn").addEventListener("click",showHome);
$("nextBtn").addEventListener("click",()=>finishStage(false));
$("continueBtn").addEventListener("click",()=>{
  const id=Math.min(state.progress.unlocked,curriculum.length);
  startStage(id);
});

document.addEventListener("visibilitychange",()=>{
  if(!state.startTime)return;
  if(document.hidden){
    state.pauseStarted=Date.now();
  }else if(state.pauseStarted){
    state.pauseMs += Date.now()-state.pauseStarted;
    state.pauseStarted=null;
  }
});

function renderStages(){
  $("stageGrid").innerHTML=curriculum.map(stage=>{
    const unlocked=stage.id<=state.progress.unlocked;
    const best=state.progress.levels[stage.id]?.bestAccuracy || 0;
    return `<button class="stage-card ${unlocked?"":"locked"}" data-stage="${stage.id}" ${unlocked?"":"disabled"}>
      <div class="icon">${stage.icon}</div>
      <h4>Stage ${stage.id}: ${stage.title}</h4>
      <p>${stage.desc}</p>
      <div class="meta"><span>${stage.targets.length} targets</span><span>${best?best+"% best":"Not started"}</span></div>
    </button>`;
  }).join("");
  document.querySelectorAll("[data-stage]").forEach(btn=>btn.addEventListener("click",()=>startStage(Number(btn.dataset.stage))));
}

function renderDashboard(){
  const s=state.sessions;
  const stars=s.reduce((a,b)=>a+b.stars,0);
  const bestAcc=s.length?Math.max(...s.map(x=>x.accuracy)):0;
  const bestWpm=s.length?Math.max(...s.map(x=>x.wpm)):0;
  const avgAcc=s.length?Math.round(s.reduce((a,b)=>a+b.accuracy,0)/s.length):0;
  const avgWpm=s.length?(s.reduce((a,b)=>a+b.wpm,0)/s.length).toFixed(1):0;
  const mins=Math.round(s.reduce((a,b)=>a+b.durationSeconds,0)/60);
  $("totalStars").textContent=stars;
  $("bestAccuracy").textContent=bestAcc+"%";
  $("bestWpm").textContent=bestWpm;
  $("sessionsPlayed").textContent=s.length;
  $("avgAccuracy").textContent=avgAcc+"%";
  $("avgWpm").textContent=avgWpm;
  $("practiceMinutes").textContent=mins;
  $("recentSessions").innerHTML=s.slice(-6).reverse().map(x=>`
    <div class="session-row">
      <strong>${x.stageTitle}</strong>
      <span>${x.accuracy}% accuracy</span>
      <span>${x.wpm} WPM</span>
      <span>${x.durationSeconds}s</span>
    </div>`).join("") || "<p class='helper'>No sessions yet. Start the first stage.</p>";
}

function startStage(id){
  clearGame();
  const stage=curriculum.find(x=>x.id===id);
  if(!stage)return;
  state.currentStage=stage;
  state.score=0;state.attempts=0;state.correct=0;state.charsTyped=0;state.index=0;
  state.startTime=Date.now();state.pauseMs=0;state.pauseStarted=null;
  $("homeScreen").classList.remove("active");
  $("gameScreen").classList.add("active");
  $("stageTitle").textContent=`Stage ${stage.id}: ${stage.title}`;
  $("levelTitle").textContent=stage.desc;
  updateMetrics();
  speak(`Stage ${stage.id}. ${stage.title}. Let us begin.`);
  launchStageGame();
}

function launchStageGame(){
  clearGame();
  const game=state.currentStage.game;
  if(game==="balloon") balloonGame();
  if(game==="falling") fallingGame();
  if(game==="treasure") treasureGame();
  if(game==="word") wordGame();
  if(game==="sentence") sentenceGame();
  if(game==="code") codeGame();
}

function speedConfig(){
  return {
    "extra-slow":{move:24000,spawn:3500,max:3},
    "slow":{move:18000,spawn:2500,max:4},
    "normal":{move:11000,spawn:1500,max:6}
  }[state.speed];
}

function balloonGame(){
  const cfg=speedConfig(), targets=state.currentStage.targets, needed=Math.min(15,targets.length);
  $("gameStage").style.background="linear-gradient(#b8eaff,#fff 72%,#8bd47a 72%)";
  let completed=0;
  function spawn(){
    if($("gameStage").querySelectorAll(".balloon").length>=cfg.max)return;
    const value=targets[Math.floor(Math.random()*targets.length)];
    const b=document.createElement("div");
    b.className="balloon"; b.textContent=value; b.dataset.value=value;
    b.style.left=(Math.random()*82)+"%";
    b.style.background=["#ff6b6b","#7357ff","#31c48d","#ff9f43","#e056fd"][Math.floor(Math.random()*5)];
    b.style.animationDuration=cfg.move+"ms";
    $("gameStage").appendChild(b);
    b.addEventListener("animationend",()=>b.remove(),{once:true});
  }
  for(let i=0;i<2;i++)setTimeout(spawn,i*500);
  const timer=setInterval(spawn,cfg.spawn);
  window.onkeydown=e=>{
    const key=e.key.toUpperCase();
    state.attempts++;state.charsTyped++;
    const match=[...$("gameStage").querySelectorAll(".balloon")].find(x=>x.dataset.value.toUpperCase()===key);
    if(match){
      state.correct++;state.score+=2;completed++;match.classList.add("pop");setTimeout(()=>match.remove(),220);
      successSound();message(`Great! You found ${key}.`);speak("Great job");
      if(completed>=needed){clearInterval(timer);finishStage(true);}
    }else gentleError();
    updateMetrics(completed/needed*100);
  };
  state.cleanup.push(()=>clearInterval(timer));
}

function fallingGame(){
  const cfg=speedConfig(), targets=state.currentStage.targets, needed=Math.min(15,targets.length);
  $("gameStage").style.background="linear-gradient(#dff6ff,#fff 80%,#82d07a 80%)";
  let completed=0;
  function spawn(){
    if($("gameStage").querySelectorAll(".falling").length>=cfg.max)return;
    const value=targets[Math.floor(Math.random()*targets.length)];
    const d=document.createElement("div");
    d.className="falling";d.textContent=value;d.dataset.value=value;
    d.style.left=(Math.random()*86)+"%";d.style.animationDuration=cfg.move+"ms";
    $("gameStage").appendChild(d);d.addEventListener("animationend",()=>d.remove(),{once:true});
  }
  for(let i=0;i<2;i++)setTimeout(spawn,i*600);
  const timer=setInterval(spawn,cfg.spawn);
  window.onkeydown=e=>{
    const key=e.key;
    state.attempts++;state.charsTyped++;
    const match=[...$("gameStage").querySelectorAll(".falling")].find(x=>x.dataset.value===key||x.dataset.value.toUpperCase()===key.toUpperCase());
    if(match){state.correct++;state.score+=2;completed++;match.classList.add("pop");setTimeout(()=>match.remove(),220);successSound();message(`You caught ${key}!`);if(completed>=needed){clearInterval(timer);finishStage(true);}}
    else gentleError();
    updateMetrics(completed/needed*100);
  };
  state.cleanup.push(()=>clearInterval(timer));
}

function treasureGame(){
  const targets=state.currentStage.targets, needed=Math.min(12,targets.length);
  let completed=0,target=targets[0];
  const keys=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", "SPACE","ENTER","BACKSPACE","SHIFT","<",">","/","=","(",")","[","]","{","}","\"",":",";",".",",","!"];
  function draw(){
    target=targets[Math.floor(Math.random()*targets.length)];
    $("gameStage").innerHTML=`<div class="center"><div style="width:min(920px,96%)">
      <div style="font-size:5.5rem">🧰</div><p class="helper">Find and press the glowing key.</p>
      <div class="prompt">${displayKey(target)}</div>
      <div class="keyboard">${keys.map(k=>`<div class="key ${sameKey(k,target)?"target":""}">${displayKey(k)}</div>`).join("")}</div>
    </div></div>`;
    speak(`Press ${displayKey(target)}`);
  }
  window.onkeydown=e=>{
    const actual=normalizeKey(e);
    state.attempts++;state.charsTyped++;
    if(sameKey(actual,target)){state.correct++;state.score+=2;completed++;successSound();message("Treasure key found!");if(completed>=needed)return finishStage(true);setTimeout(draw,450);}
    else gentleError();
    updateMetrics(completed/needed*100);
  };
  draw();
}

function wordGame(){
  const words=state.currentStage.targets,needed=Math.min(10,words.length);let completed=0;
  function show(){
    const word=words[(state.index++)%words.length];let typed="";
    $("gameStage").innerHTML=`<div class="center"><div>
      <div style="font-size:6rem">${emojiFor(word)}</div>
      <p class="helper">Type the word slowly.</p><div class="word">${word}</div>
      <div class="letter-boxes">${[...word].map((c,i)=>`<span data-i="${i}">${c}</span>`).join("")}</div>
    </div></div>`;
    speak(`Type ${word}`);
    window.onkeydown=e=>{
      if(e.key.length!==1)return;
      state.attempts++;state.charsTyped++;
      if(e.key.toLowerCase()===word[typed.length].toLowerCase()){
        typed+=e.key;state.correct++;$("gameStage").querySelector(`[data-i="${typed.length-1}"]`).classList.add("done");successSound();
        if(typed.length===word.length){completed++;state.score+=word.length;message(`Wonderful! You typed ${word}.`);if(completed>=needed)return setTimeout(()=>finishStage(true),500);setTimeout(show,650);}
      }else gentleError();
      updateMetrics(completed/needed*100);
    };
  }
  show();
}

function sentenceGame(){
  const sentences=state.currentStage.targets,needed=Math.min(6,sentences.length);let completed=0;
  function show(){
    const text=sentences[(state.index++)%sentences.length];
    $("gameStage").innerHTML=`<div class="center"><div style="width:min(850px,96%)">
      <p class="helper">Copy the sentence. Use Backspace to correct mistakes.</p>
      <div class="word" style="font-size:clamp(2rem,6vw,4rem)">${text}</div>
      <textarea id="sentenceInput" class="code-input" spellcheck="false"></textarea>
    </div></div>`;
    const input=$("sentenceInput");input.focus();speak(text);
    let last="";
    input.addEventListener("input",()=>{
      const current=input.value;
      if(current.length>last.length){state.attempts++;state.charsTyped++;const pos=current.length-1;if(current[pos]===text[pos])state.correct++;else gentleError();}
      last=current;
      if(current===text){completed++;state.score+=text.length;successSound();message("Excellent sentence!");if(completed>=needed)return setTimeout(()=>finishStage(true),650);setTimeout(show,700);}
      updateMetrics(completed/needed*100);
    });
  }
  show();
}

function codeGame(){
  const items=state.currentStage.targets,needed=items.length;let completed=0;
  function show(){
    const code=items[completed];
    $("gameStage").innerHTML=`<div class="center"><div class="code-box">
      <p class="helper" style="color:#b9d2e3">Copy the code exactly.</p>
      <div class="code-target">${escapeHtml(code)}</div>
      <textarea id="codeInput" class="code-input" spellcheck="false"></textarea>
      <div id="preview" class="preview">Your result appears here.</div>
    </div></div>`;
    const input=$("codeInput");input.focus();let last="";
    input.addEventListener("input",()=>{
      const current=input.value;
      if(current.length>last.length){state.attempts++;state.charsTyped++;const pos=current.length-1;if(current[pos]===code[pos])state.correct++;else gentleError();}
      last=current;
      if(current===code){
        completed++;state.score+=code.length;successSound();message("You typed real code!");
        if(state.currentStage.id===11)$("preview").innerHTML=code;else $("preview").textContent="JavaScript typed correctly!";
        if(completed>=needed)return setTimeout(()=>finishStage(true),850);setTimeout(show,900);
      }
      updateMetrics(completed/needed*100);
    });
  }
  show();
}

function finishStage(completed){
  if(!state.currentStage)return;
  clearGame();
  const duration=Math.max(1,Math.round((Date.now()-state.startTime-state.pauseMs)/1000));
  const accuracy=state.attempts?Math.round(state.correct/state.attempts*100):0;
  const minutes=duration/60;
  const wpm=minutes>0?Math.max(0,Math.round((state.charsTyped/5)/minutes)):0;
  const cpm=minutes>0?Math.round(state.charsTyped/minutes):0;
  const stars=accuracy>=90?3:accuracy>=75?2:1;
  const session={
    id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),
    player:state.player||"Player",
    stageId:state.currentStage.id,
    stageTitle:state.currentStage.title,
    accuracy,wpm,cpm,stars,score:state.score,
    attempts:state.attempts,correct:state.correct,characters:state.charsTyped,
    durationSeconds:duration,speedMode:state.speed,completed,
    createdAt:new Date().toISOString()
  };
  state.sessions.push(session);
  state.sessions=state.sessions.slice(-100);
  const old=state.progress.levels[state.currentStage.id]||{};
  state.progress.levels[state.currentStage.id]={
    bestAccuracy:Math.max(old.bestAccuracy||0,accuracy),
    bestWpm:Math.max(old.bestWpm||0,wpm),
    completed:true
  };
  if(completed&&accuracy>=60&&state.currentStage.id===state.progress.unlocked&&state.progress.unlocked<curriculum.length){
    state.progress.unlocked++;
  }
  localStorage.setItem("kta_sessions",JSON.stringify(state.sessions));
  localStorage.setItem("kta_progress",JSON.stringify(state.progress));
  sendToServer(session);
  celebrate();speak(`Great job. Your accuracy is ${accuracy} percent.`);
  $("gameStage").innerHTML=`<div class="center"><div>
    <div style="font-size:7rem">🏆</div>
    <h2>${completed?"Stage Complete!":"Practice Saved!"}</h2>
    <p class="helper">You are improving every time you practise.</p>
    <div class="progress-cards" style="grid-template-columns:repeat(4,1fr)">
      <div><strong>${accuracy}%</strong><span>Accuracy</span></div>
      <div><strong>${wpm}</strong><span>WPM</span></div>
      <div><strong>${cpm}</strong><span>CPM</span></div>
      <div><strong>${stars}</strong><span>Stars</span></div>
    </div>
    <button class="primary-btn" onclick="showHome()">Back to Stages</button>
  </div></div>`;
}

function updateMetrics(progress=0){
  const accuracy=state.attempts?Math.round(state.correct/state.attempts*100):100;
  const elapsed=state.startTime?Math.max(1,(Date.now()-state.startTime-state.pauseMs)/1000):1;
  const wpm=Math.round((state.charsTyped/5)/(elapsed/60));
  $("scoreValue").textContent=state.score;
  $("accuracyValue").textContent=accuracy+"%";
  $("wpmValue").textContent=Math.max(0,wpm);
  $("levelProgress").style.width=Math.min(100,progress)+"%";
}
function showHome(){
  clearGame();state.startTime=null;state.currentStage=null;
  $("gameScreen").classList.remove("active");$("homeScreen").classList.add("active");
  renderStages();renderDashboard();
}
function clearGame(){state.cleanup.forEach(fn=>fn());state.cleanup=[];window.onkeydown=null;$("gameStage").innerHTML="";}
function message(t){$("messageBar").textContent=t}
function gentleError(){errorSound();message("Nice try. Look again.");}
function normalizeKey(e){if(e.key===" ")return " ";if(e.key==="Enter")return "ENTER";if(e.key==="Backspace")return "BACKSPACE";if(e.key==="Shift")return "SHIFT";return e.key;}
function sameKey(a,b){return String(a).toUpperCase()===String(b).toUpperCase()}
function displayKey(k){return k===" "||k==="SPACE"?"SPACE":k}
function emojiFor(word){
  const map={cat:"🐱",dog:"🐶",sun:"☀️",mum:"👩",dad:"👨",car:"🚗",bus:"🚌",cup:"🥤",fish:"🐟",bird:"🐦",tree:"🌳",rain:"🌧️",star:"⭐",moon:"🌙",frog:"🐸",duck:"🦆",lion:"🦁",bear:"🐻",apple:"🍎",house:"🏠",water:"💧",train:"🚆",plane:"✈️",monkey:"🐵",rabbit:"🐰",rocket:"🚀",garden:"🌻",laptop:"💻",keyboard:"⌨️"};
  return map[word]||"🌟";
}
function speak(text){if(!state.sound||!("speechSynthesis"in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.75;u.pitch=1.2;window.speechSynthesis.speak(u);}
function tone(freq,d=.08,delay=0){if(!state.sound)return;try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;o.type="sine";g.gain.setValueAtTime(.08,ctx.currentTime+delay);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+delay+d);o.connect(g);g.connect(ctx.destination);o.start(ctx.currentTime+delay);o.stop(ctx.currentTime+delay+d);}catch(e){}}
function successSound(){tone(520,.07);tone(680,.08,.08);tone(840,.1,.16)}
function errorSound(){tone(190,.09)}
function celebrate(){const box=$("celebration"),items=["🎉","⭐","✨","🎈","🌟"];for(let i=0;i<35;i++){const s=document.createElement("span");s.className="confetti";s.textContent=items[Math.floor(Math.random()*items.length)];s.style.left=Math.random()*100+"vw";s.style.animationDelay=Math.random()*.7+"s";box.appendChild(s);setTimeout(()=>s.remove(),2400);}}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
async function sendToServer(session){
  try{
    await fetch("api.php",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save_session",session})});
  }catch(e){console.log("Saved locally. Server sync unavailable.");}
}

window.showHome=showHome;
renderStages();renderDashboard();
