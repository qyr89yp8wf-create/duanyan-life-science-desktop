@echo off
setlocal
cd /d "%~dp0"
set "DEST=%LOCALAPPDATA%\Programs\DuanyanDesktopV2"
robocopy "." "%DEST%" Duanyan.exe *.dll LICENSE.txt NOTICE.txt /R:1 /W:1
if errorlevel 8 goto fail
robocopy "www" "%DEST%\www" /E /R:1 /W:1
if errorlevel 8 goto fail
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $w=New-Object -ComObject WScript.Shell; foreach($folder in 'Programs','Desktop'){$s=$w.CreateShortcut(($w.SpecialFolders.Item($folder)+'\Duanyan Desktop V2.lnk'));$s.TargetPath=$env:DEST+'\Duanyan.exe';$s.WorkingDirectory=$env:DEST;$s.Save()}"
if errorlevel 1 goto fail
start "" "%DEST%\Duanyan.exe"
exit /b
:fail
echo Installation failed. Close Duanyan Desktop and retry.
pause
exit /b 1
