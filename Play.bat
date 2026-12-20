@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
call "Play Aftershock.bat" --sysu %*
set "code=%errorlevel%"
popd
exit /b %code%
