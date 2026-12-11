@echo off
rem Living Photostrips test kit: starts the small local server and opens the kit in Chrome.
cd /d "%~dp0"
start "Living Photostrips test kit" /min node serve.mjs
timeout /t 2 /nobreak >nul
start "" chrome "http://localhost:4190/prepare.html"
