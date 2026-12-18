@echo off
setlocal
pushd "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0Tools\BuildSalon.ps1" %*
set "salon_status=%errorlevel%"
popd
if not "%salon_status%"=="0" (
  echo GTA Salon build failed. Read the error above.
  pause
)
exit /b %salon_status%
