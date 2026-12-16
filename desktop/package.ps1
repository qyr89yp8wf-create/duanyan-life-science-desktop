$ErrorActionPreference="Stop"
Set-Location "$PSScriptRoot\.."
& ./desktop/build.ps1
Copy-Item desktop/*LICENSE*.txt dist/www
Copy-Item desktop/README.txt dist
$files=@("dist/README.txt","dist/www","dist/Duanyan.exe","dist/WebView2Loader.dll","dist/Microsoft.Web.WebView2.WinForms.dll","dist/Microsoft.Web.WebView2.Core.dll","dist/LICENSE.txt","dist/NOTICE.txt")
Compress-Archive -Path $files -DestinationPath Duanyan-Desktop-v2-portable.zip -Force
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /codepage:65001 /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:Microsoft.CSharp.dll /resource:Duanyan-Desktop-v2-portable.zip,app.zip /win32manifest:desktop/app.manifest /win32icon:desktop/logo.ico /out:Duanyan-Desktop-v2-Setup.exe desktop\Setup.cs
if($LASTEXITCODE){throw "Setup build failed"}
Get-Item Duanyan-Desktop-v2* | Select-Object Name,Length
