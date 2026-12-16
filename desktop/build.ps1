param([switch]$Verify)
$ErrorActionPreference="Stop"
Set-Location "$PSScriptRoot\.."
node desktop/build.cjs --webview
if($LASTEXITCODE){throw "UI build failed"}
if(!(Test-Path sdk/lib/net462/Microsoft.Web.WebView2.Core.dll)){
    if(!(Test-Path webview.zip)){Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg' -OutFile webview.zip}
    Expand-Archive webview.zip sdk
}
foreach($item in (Get-Item sdk/lib/net462/Microsoft.Web.WebView2.Core.dll,sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll,sdk/runtimes/win-x64/native/WebView2Loader.dll,sdk/LICENSE.txt,sdk/NOTICE.txt)){
 $dest=Join-Path 'dist' $item.Name
 if(!(Test-Path $dest) -or (Get-FileHash $item.FullName).Hash -ne (Get-FileHash $dest).Hash){Copy-Item $item.FullName $dest}
}
$flags=@('/nologo','/target:winexe','/platform:x64','/codepage:65001','/r:System.Web.Extensions.dll','/r:dist/Microsoft.Web.WebView2.Core.dll','/r:dist/Microsoft.Web.WebView2.WinForms.dll','/win32manifest:desktop/app.manifest')
if(Test-Path desktop/logo.ico){$flags+='/win32icon:desktop/logo.ico'}
if($Verify){$flags+=@('/define:VERIFY','/out:dist/Verify.exe','desktop\Verify.cs')}else{$flags+='/out:dist/Duanyan.exe'}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @flags desktop\App.cs desktop\Frame.cs desktop\Skills.cs
if($LASTEXITCODE){throw "Native build failed"}
Copy-Item desktop/Install.cmd dist



