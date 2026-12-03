@echo off
title TableOS Launcher
cd /d "%~dp0"
if exist "backend\venv\Scripts\python.exe" (
    "backend\venv\Scripts\python.exe" run.py
) else (
    python run.py
)
