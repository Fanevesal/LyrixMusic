@echo off
cd /d "%~dp0"
if not exist xlsx.exe (
  echo xlsx.exe was not found next to this file.
  pause
  exit /b 1
)
powershell -NoProfile -Command "Unblock-File -LiteralPath '.\xlsx.exe'; if (Test-Path '.\_internal') { Get-ChildItem '.\_internal' -Recurse -File | Unblock-File }"
start "" xlsx.exe