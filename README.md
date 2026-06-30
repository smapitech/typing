# Kids Typing Adventure — Stages Edition

This package contains a working frontend and a small PHP progress endpoint.

## Features

- 12 learning stages
- Full alphabet
- Lowercase letters
- Two-letter, three-letter, four-letter and longer words
- Numbers
- Simple sentences
- Coding symbols
- Mini HTML
- Mini JavaScript
- Extra Slow, Slow and Normal modes
- Spoken instructions
- Success and gentle error sounds
- WPM, CPM and accuracy
- Stage unlocking
- LocalStorage progress
- Optional PHP session saving
- Backend-ready session JSON

## Files

- index.html
- style.css
- app.js
- api.php
- schema.sql

## Simple hosting

Upload all files into the same public folder.

Create a writable folder named `storage`, or allow `api.php` to create it.

The simple PHP endpoint stores sessions inside:

storage/sessions.json

## Local use

You can open index.html directly, but PHP saving requires a web server.

For PHP development:

php -S localhost:8000

Then open:

http://localhost:8000

## Laravel integration

Codex can replace `sendToServer()` in `app.js` with a Laravel endpoint such as:

POST /student/game-sessions/complete

Use the structure in `schema.sql` as a starting point for the Laravel migration.

The frontend sends:

- player
- stageId
- stageTitle
- accuracy
- WPM
- CPM
- score
- stars
- attempts
- correct answers
- characters typed
- duration
- speed mode
- completion status
- date
