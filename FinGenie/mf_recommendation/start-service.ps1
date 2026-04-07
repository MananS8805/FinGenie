#!/usr/bin/env pwsh
# Start mf-service (Recommendation Engine)

param(
    [switch]$Debug = $false
)

$serviceRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FinGenie mf-service (Recommendations)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$pythonExe = Join-Path $serviceRoot "mf_env\Scripts\python.exe"

if (!(Test-Path $pythonExe)) {
    Write-Host "✗ Python venv not found" -ForegroundColor Red
    exit 1
}

Write-Host "Starting recommendation engine..." -ForegroundColor Green
Write-Host ""
Write-Host "Listening on: http://localhost:8001" -ForegroundColor Cyan
Write-Host "API: http://localhost:8001/recommend" -ForegroundColor Cyan
Write-Host ""

if ($Debug) {
    & $pythonExe api.py
} else {
    & $pythonExe api.py
}
