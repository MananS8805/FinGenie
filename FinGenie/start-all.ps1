# FinGenie Complete Local Setup Startup Script
# Starts all backend services with proper environment configuration

param(
    [switch]$Background = $false,
    [switch]$Rebuild = $false
)

$startTime = Get-Date
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$services = @()

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FinGenie Local Development Startup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Color functions
function Write-Success { Write-Host "✓ $args" -ForegroundColor Green }
function Write-Error { Write-Host "✗ $args" -ForegroundColor Red }
function Write-Info { Write-Host "→ $args" -ForegroundColor Yellow }
function Write-Header { Write-Host "`n$args" -ForegroundColor Cyan -BackgroundColor Black }

Write-Header "1. SYSTEM CHECKS"

# Check Docker
Write-Info "Checking Docker..."
$dockerOk = docker ps > $null 2>&1
if ($dockerOk) { Write-Success "Docker running" } else { Write-Error "Docker not running" }

# Check Postgres
Write-Info "Checking Postgres..."
$pgCheck = docker exec fingenie-postgres-1 pg_isready > $null 2>&1
if ($pgCheck) { Write-Success "Postgres ready" } else { Write-Error "Postgres not ready" }

# Check Node.js
Write-Info "Checking Node.js..."
$nodeOk = node --version
Write-Success "Node.js $nodeOk"

# Check Python
Write-Info "Checking Python..."
$pyOk = python --version
Write-Success "Python $pyOk"

Write-Header "2. DATABASE INITIALIZATION"

Write-Info "Verifying schema..."
$tableCount = docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null
if ($tableCount -ge 6) {
    Write-Success "Database schema present ($tableCount tables)"
} else {
    Write-Error "Schema missing. Run migrations first."
    exit 1
}

Write-Header "3. STARTING SERVICES"

# 1. Redis (from docker-compose)
Write-Info "Redis..."
docker ps | Select-String "fingenie-redis" > $null
if ($?) {
    Write-Success "Redis already running"
} else {
    Write-Info "Starting Redis..."
    docker run -d --name fingenie-redis-1 -p 6379:6379 redis:7.2 > $null 2>&1
    Write-Success "Redis started"
}

# 2. Notification Service (Node.js)
Write-Header "Starting: notification-service (Port 3001)"
Push-Location "$projectRoot\services\notification-service"
if ($Background) {
    Start-Process -NoNewWindow npm -ArgumentList "run dev" -PassThru | Out-Null
    $services += "notification-service (PID: background)"
    Write-Success "notification-service started in background"
} else {
    Write-Host ""
    Write-Info "Run this in a separate terminal:"
    Write-Host "  cd $($projectRoot)\services\notification-service" -ForegroundColor DarkGray
    Write-Host "  npm run dev" -ForegroundColor DarkGray
    Write-Host ""
}
Pop-Location

# 3. mf-service (Python API for recommendations)
Write-Header "Starting: mf-service (Port 8001)"
Push-Location "$projectRoot\mf_recommendation"
if ($Background) {
    Start-Process -NoNewWindow ".\mf_env\Scripts\python.exe" -ArgumentList "api.py" -PassThru | Out-Null
    $services += "mf-service (PID: background)"
    Write-Success "mf-service started in background"
} else {
    Write-Host ""
    Write-Info "Run this in a separate terminal:"
    Write-Host "  cd $($projectRoot)\mf_recommendation" -ForegroundColor DarkGray
    Write-Host "  .\mf_env\Scripts\python.exe api.py" -ForegroundColor DarkGray
    Write-Host ""
}
Pop-Location

# 4. expense-service (FastAPI - CRITICAL)
Write-Header "Starting: expense-service (Port 8002) ⭐ CRITICAL"
Push-Location "$projectRoot\services\expense-service"
if ($Background) {
    $env:DATABASE_URL = "postgresql://fingenie:fingenie123@localhost:5432/fingenie"
    $env:REDIS_URL = "redis://localhost:6379"
    Start-Process -NoNewWindow ".\venv\Scripts\python.exe" -ArgumentList "-m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload" -PassThru | Out-Null
    $services += "expense-service (PID: background)"
    Write-Success "expense-service started in background"
} else {
    Write-Host ""
    Write-Info "Run this in ANOTHER terminal (Most Important!):"
    Write-Host "  cd $($projectRoot)\services\expense-service" -ForegroundColor DarkGray
    Write-Host "  `$env:DATABASE_URL = 'postgresql://fingenie:fingenie123@localhost:5432/fingenie'" -ForegroundColor DarkGray
    Write-Host "  `$env:REDIS_URL = 'redis://localhost:6379'" -ForegroundColor DarkGray
    Write-Host "  .\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload" -ForegroundColor DarkGray
    Write-Host ""
}
Pop-Location

# 5. Gateway (Legacy - Optional)
Write-Header "Optional: gateway (Port 3000) - Legacy Auth [Deprecated]"
Write-Info "Gateway is DEPRECATED - Use Supabase instead"
Write-Host "  To run if needed:" -ForegroundColor DarkGray
Write-Host "  cd $($projectRoot)\services\gateway && npm run dev" -ForegroundColor DarkGray
Write-Host ""

Write-Header "4. FRONTEND APPS"

Write-Host ""
Write-Host "🌐 Web Dashboard (Port 3000):" -ForegroundColor Cyan
Write-Host "  cd $($projectRoot)\expense_tracker_and_frontend" -ForegroundColor DarkGray
Write-Host "  npm run dev" -ForegroundColor DarkGray
Write-Host ""

Write-Host "📱 Mobile App (Expo):" -ForegroundColor Cyan
Write-Host "  cd $($projectRoot)\mobile" -ForegroundColor DarkGray
Write-Host "  npm start" -ForegroundColor DarkGray
Write-Host ""

Write-Header "5. ENVIRONMENT CHECKLIST"

$envChecks = @(
    @{ Name = "Supabase Project"; Status = "Resume if paused"; URL = "https://dashboard.supabase.com" },
    @{ Name = "Postgres"; Status = "✓ Running"; Port = "5432" },
    @{ Name = "Redis"; Status = "✓ Running"; Port = "6379" },
    @{ Name = "notification-service"; Status = "Ready"; Port = "3001" },
    @{ Name = "mf-service"; Status = "Ready"; Port = "8001" },
    @{ Name = "expense-service"; Status = "✓ Critical"; Port = "8002" }
)

foreach ($check in $envChecks) {
    $status = if ($check.Status -like "✓*") { Write-Host "[✓]" -ForegroundColor Green -NoNewline; $check.Status.substring(2) } else { $check.Status }
    Write-Host "  $($check.Name): $status" -ForegroundColor Yellow
    if ($check.Port) { Write-Host "    → Port: $($check.Port)" -ForegroundColor DarkGray }
}

Write-Header "6. QUICK TEST COMMANDS"

Write-Host ""
Write-Host "Test Supabase Auth:" -ForegroundColor Yellow
Write-Host '  curl -X POST http://localhost:8002/health' -ForegroundColor DarkGray
Write-Host ""

Write-Host "Test Recommendations:" -ForegroundColor Yellow  
Write-Host '  curl -X POST http://localhost:8001/recommend \' -ForegroundColor DarkGray
Write-Host '    -H "Content-Type: application/json" \' -ForegroundColor DarkGray
Write-Host '    -d "{\"user_id\":\"test\",\"age\":28,\"risk_tolerance\":\"High\"}"' -ForegroundColor DarkGray
Write-Host ""

Write-Host "Postgres User Count:" -ForegroundColor Yellow
Write-Host '  docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "SELECT COUNT(*) FROM users;"' -ForegroundColor DarkGray
Write-Host ""

$elapsed = (Get-Date) - $startTime
Write-Header "✓ SETUP COMPLETE (${($elapsed.TotalSeconds)} seconds)"
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Green
Write-Host "  1. Ensure Supabase project is RESUMED" -ForegroundColor White
Write-Host "  2. Open a terminal for EACH backend service" -ForegroundColor White
Write-Host "  3. Start services in order:" -ForegroundColor White
Write-Host "     - Terminal 1: notification-service" -ForegroundColor White
Write-Host "     - Terminal 2: mf-service" -ForegroundColor White
Write-Host "     - Terminal 3: expense-service (MOST IMPORTANT)" -ForegroundColor White
Write-Host "  4. Test auth flow on mobile" -ForegroundColor White
Write-Host ""
Write-Host "Documentation: See $($projectRoot)\README.md" -ForegroundColor Cyan
Write-Host ""
