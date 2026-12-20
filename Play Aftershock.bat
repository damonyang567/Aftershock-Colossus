@echo off
setlocal
title Aftershock Colossus - Local Server
cd /d "%~dp0"
set "NODE_EXE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" set "NODE_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%NODE_EXE%" "%~dp0runtime\launch.mjs" %*
if errorlevel 1 (
  echo Server failed to start. Use Node 20 or newer.
  pause
)
endlocal
