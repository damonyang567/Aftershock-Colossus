@echo off
setlocal DisableDelayedExpansion
if not exist "%~dp0Aftershock.exe" (
  echo Missing Aftershock.exe. Please extract the entire game ZIP first.
  pause
  exit /b 1
)
if /i "%~1"=="--server-only" goto server
if /i "%~2"=="--server-only" goto server
start "" "%~dp0Aftershock.exe" --meridian %*
exit /b %errorlevel%
:server
"%~dp0Aftershock.exe" --meridian %*
exit /b %errorlevel%
