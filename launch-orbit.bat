@echo off
title Space Engineer Dashboard
cd /d "C:\AI-Tools\Space-Dashboard"

netstat -an | find ":3118" >nul 2>&1
if %errorlevel% == 0 (
    echo [SED] Server already running - opening browser...
    start http://localhost:3118
    exit /b 0
)

echo.
echo  ==========================================
echo   Space Engineer Dashboard
echo   GDMS Space Division  ^|  Port: 3118
echo  ==========================================
echo.
echo  [SED] Starting server...
echo  [SED] Browser will open automatically when ready.
echo.

start /b powershell -WindowStyle Hidden -Command "$i=0; while($i -lt 60){ try{ $t=New-Object Net.Sockets.TcpClient('localhost',3118); $t.Close(); Start-Process 'http://localhost:3118'; break }catch{ Start-Sleep 1; $i++ } }"

node server.mjs
