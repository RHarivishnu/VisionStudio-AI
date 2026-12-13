@echo off
title VisionStudio AI Launcher
echo Starting VisionStudio AI Backend (http://localhost:8000)...
start "VisionStudio AI - Backend" cmd /k "cd /d "%~dp0backend" && .\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"

echo Starting VisionStudio AI Frontend (http://localhost:5173)...
start "VisionStudio AI - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 4 /nobreak >nul
start http://localhost:5173
echo VisionStudio AI is running! Close the two terminal windows to stop the servers.
