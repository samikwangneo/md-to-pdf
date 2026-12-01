@echo off
if "%~1"=="" (node "%~dp0md2pdf.js" --clip "%USERPROFILE%\Desktop\clipboard.pdf") else (for %%F in (%*) do node "%~dp0md2pdf.js" "%%~F")
pause
