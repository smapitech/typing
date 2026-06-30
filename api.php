<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$storageDir = __DIR__ . '/storage';
$dataFile = $storageDir . '/sessions.json';

if (!is_dir($storageDir)) {
    mkdir($storageDir, 0775, true);
}

if (!file_exists($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sessions = json_decode((string) file_get_contents($dataFile), true) ?: [];
    echo json_encode(['success' => true, 'sessions' => $sessions]);
    exit;
}

$payload = json_decode((string) file_get_contents('php://input'), true);

if (!is_array($payload) || ($payload['action'] ?? '') !== 'save_session') {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid request.']);
    exit;
}

$session = $payload['session'] ?? null;

if (!is_array($session)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Session data is required.']);
    exit;
}

$required = ['id', 'player', 'stageId', 'stageTitle', 'accuracy', 'wpm', 'durationSeconds', 'createdAt'];

foreach ($required as $field) {
    if (!array_key_exists($field, $session)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => "Missing field: {$field}"]);
        exit;
    }
}

$session['player'] = substr(strip_tags((string) $session['player']), 0, 50);
$session['stageId'] = max(1, min(12, (int) $session['stageId']));
$session['accuracy'] = max(0, min(100, (int) $session['accuracy']));
$session['wpm'] = max(0, min(300, (int) $session['wpm']));
$session['cpm'] = max(0, min(1500, (int) ($session['cpm'] ?? 0)));
$session['durationSeconds'] = max(1, min(86400, (int) $session['durationSeconds']));

$handle = fopen($dataFile, 'c+');

if (!$handle) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to open storage.']);
    exit;
}

flock($handle, LOCK_EX);
$contents = stream_get_contents($handle);
$sessions = json_decode($contents ?: '[]', true) ?: [];

foreach ($sessions as $saved) {
    if (($saved['id'] ?? '') === $session['id']) {
        flock($handle, LOCK_UN);
        fclose($handle);
        echo json_encode(['success' => true, 'duplicate' => true]);
        exit;
    }
}

$sessions[] = $session;
$sessions = array_slice($sessions, -5000);

rewind($handle);
ftruncate($handle, 0);
fwrite($handle, json_encode($sessions, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
fflush($handle);
flock($handle, LOCK_UN);
fclose($handle);

echo json_encode(['success' => true, 'message' => 'Session saved.']);
