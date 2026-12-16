@echo off
setlocal
cd /d "%~dp0"
node test.cjs
if errorlevel 1 (
  echo Check failed. See the output above.
) else (
  echo Check complete. See report.md in the new review folder.
)
pause
