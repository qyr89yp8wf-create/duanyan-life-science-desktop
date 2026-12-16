$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
& ./desktop/package.ps1
$runtime='desktop/MicrosoftEdgeWebview2Setup.exe'
if((Get-AuthenticodeSignature $runtime).Status -ne 'Valid'){throw 'Invalid runtime signature'}
$stage=Join-Path (Get-Location) ("qa/desktop/share-"+[guid]::NewGuid().ToString('N').Substring(0,8))
$dir=Join-Path $stage 'Duanyan-Desktop-v2'
$zip='Duanyan-Desktop-v2-Windows-x64.zip'
Expand-Archive Duanyan-Desktop-v2-portable.zip -DestinationPath $dir
New-Item -ItemType Directory "$dir/Runtime"|Out-Null
Copy-Item $runtime "$dir/Runtime"
Compress-Archive -LiteralPath $dir -DestinationPath $zip -Force
Expand-Archive $zip "$stage/check"
$check=Join-Path $stage 'check/Duanyan-Desktop-v2'
$files=Get-ChildItem $dir -File -Recurse
foreach($f in $files){
 $rel=$f.FullName.Substring($dir.Length+1)
 if((Get-FileHash -LiteralPath $f.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $check $rel)).Hash){throw $rel}
}
foreach($f in 'www/index.html','www/workspace.css','Duanyan.exe','README.txt','WebView2Loader.dll','Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll'){
 if((Get-FileHash "dist/$f").Hash -ne (Get-FileHash "$check/$f").Hash){throw $f}
}
if(Get-ChildItem $check -Recurse | Where-Object {$_.Name -match '^(Verify.exe|verify-data|Profile|projects.json|native-test.txt)$'}){throw 'Unexpected item'}
"PASS $($files.Count) files verified" | Set-Content delivery/checks/package.txt
Get-FileHash $zip,Duanyan-Desktop-v2-Setup.exe,dist/Duanyan.exe | ForEach-Object { "$($_.Hash)  $(Split-Path $_.Path -Leaf)" } | Set-Content delivery/SHA256.txt
Get-Content delivery/checks/package.txt,delivery/SHA256.txt
$check
