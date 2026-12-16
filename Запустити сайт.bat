@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Сайт запускається: http://localhost:5577
start "" http://localhost:5577
python -m http.server 5577
