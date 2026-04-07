#!/usr/bin/env pwsh
# Start notification-service (WebSocket Real-time Updates)

$serviceRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FinGenie notification-service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Starting notification service..." -ForegroundColor Green
Write-Host ""
Write-Host "Listening on: http://localhost:3001" -ForegroundColor Cyan
Write-Host "Socket.IO: ws://localhost:3001" -ForegroundColor Cyan
Write-Host ""

Set-Location $serviceRoot
npm run dev
