@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0.." || exit /b 1
set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
    echo The Windows .NET Framework C# compiler is required to rebuild the launcher.
    popd
    exit /b 1
)
if not exist "launcher\obj\" mkdir "launcher\obj"
"%CSC%" /nologo /noconfig /codepage:65001 /warnaserror+ /optimize+ /target:exe /reference:System.dll /reference:System.Core.dll /reference:System.Drawing.dll /out:launcher\obj\Pack.exe launcher\Pack.cs
if errorlevel 1 goto fail
"launcher\obj\Pack.exe" "launcher\obj"
if errorlevel 1 goto fail
"%CSC%" /nologo /noconfig /codepage:65001 /warnaserror+ /optimize+ /target:winexe /platform:anycpu /reference:System.dll /reference:System.Core.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /win32manifest:launcher\app.manifest /win32icon:launcher\obj\game.ico /resource:launcher\obj\game.list,game.list /out:Aftershock.exe launcher\Aftershock.cs launcher\LocalGame.cs launcher\GameWindow.cs
if errorlevel 1 goto fail
echo Built Aftershock.exe
popd
exit /b 0
:fail
popd
exit /b 1
