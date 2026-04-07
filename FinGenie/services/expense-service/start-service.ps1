#!/usr/bin/env pwsh
# Start expense-service (FastAPI)
# This is the most critical service - all other services depend on it

param(
    [switch]$Debug = $false,
    [switch]$NoReload = $false
)

$serviceRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FinGenie expense-service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Set environment variables
$env:DATABASE_URL = "postgresql://fingenie:fingenie123@localhost:5432/fingenie"
$env:REDIS_URL = "redis://localhost:6379"
$env:JWT_SECRET = "fingenie_secret_key_change_in_production"

Write-Host "Environment Configuration:" -ForegroundColor Yellow
Write-Host "  DATABASE_URL: $env:DATABASE_URL" -ForegroundColor DarkGray
Write-Host "  REDIS_URL: $env:REDIS_URL" -ForegroundColor DarkGray
Write-Host ""

# Check database
Write-Host "Checking database connection..." -ForegroundColor Yellow
$pythonExe = Join-Path $serviceRoot "venv\Scripts\python.exe"

if (!(Test-Path $pythonExe)) {
    Write-Host "✗ Python venv not found at $pythonExe" -ForegroundColor Red
    Write-Host "  Run: python -m venv venv" -ForegroundColor DarkGray
    exit 1
}

# Build uvicorn command
$uvicornArgs = @("app.main:app", "--host", "0.0.0.0", "--port", "8002")

if (!$NoReload) {
    $uvicornArgs += "--reload"
}

if ($Debug) {
    $uvicornArgs += "--log-level", "debug"
}

Write-Host "Starting expense-service..." -ForegroundColor Green
Write-Host ""
Write-Host "Listening on: http://localhost:8002" -ForegroundColor Cyan
Write-Host "Health check: http://localhost:8002/health" -ForegroundColor Cyan
Write-Host "Docs: http://localhost:8002/docs" -ForegroundColor Cyan
Write-Host ""

# Start the service
& $pythonExe -m uvicorn @uvicornArgs
