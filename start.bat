@echo off
cd /d "%~dp0"
title Daraeiban - Local Server
where powershell.exe >nul 2>nul
if errorlevel 1 (
  echo Windows PowerShell was not found. It is included with supported Windows versions.
  pause
  exit /b 1
)
start "Daraeiban Server" powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
timeout /t 2 /nobreak >nul
powershell.exe -NoProfile -Command "$c=@((Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),(Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),(Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')) | Where-Object { Test-Path $_ } | Select-Object -First 1; if($c){Start-Process $c -ArgumentList 'http://127.0.0.1:8080/'} else {Start-Process 'http://127.0.0.1:8080/'}"
