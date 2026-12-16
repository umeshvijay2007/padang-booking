# Start local PadangBooking full-stack environment:
# 1. MySQL 8.4 Server (127.0.0.1:3306)
# 2. Express API (http://localhost:5000)
# 3. Vite React App (http://localhost:5173)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mysqld = "C:\Users\umesh\mysql84\SourceDir\PFiles64\MySQL\MySQL Server 8.4\bin\mysqld.exe"
$myIni = "C:\Users\umesh\mysql-data\my.ini"

Write-Host "Starting MySQL 8.4 Server on 127.0.0.1:3306..." -ForegroundColor Cyan
$dbProc = Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=$myIni" -WorkingDirectory "C:\Users\umesh\mysql-data" -PassThru -WindowStyle Hidden

for ($i = 0; $i -lt 15; $i++) {
  if (Test-NetConnection -ComputerName 127.0.0.1 -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue) { break }
  Start-Sleep -Seconds 1
}

Write-Host "Starting PadangBooking API on http://localhost:5000..." -ForegroundColor Cyan
$apiProc = Start-Process -FilePath "node" -ArgumentList "src\server.js" -WorkingDirectory (Join-Path $root "padangbooking-api") -PassThru -WindowStyle Normal

Write-Host "Starting PadangBooking React Frontend on http://localhost:5173..." -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop all local servers." -ForegroundColor Yellow

try {
  Push-Location (Join-Path $root "padangbooking-react")
  & npm.cmd run dev
} finally {
  Pop-Location
  Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
  Stop-Process -Id $dbProc.Id -Force -ErrorAction SilentlyContinue
  Write-Host "Stopped local MySQL, API, and Vite servers." -ForegroundColor Green
}
