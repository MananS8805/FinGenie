# 🔥 FinGenie Quick Reference Card

## START SERVICES (In 3 Separate Terminals)

### Terminal 1: expense-service (PORT 8002) ⭐ CRITICAL
```bash
cd services\expense-service
$env:DATABASE_URL="postgresql://fingenie:fingenie123@localhost:5432/fingenie"
$env:REDIS_URL="redis://localhost:6379"
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
```

### Terminal 2: mf-service (PORT 8001)
```bash
cd mf_recommendation
.\mf_env\Scripts\python.exe api.py
```

### Terminal 3: notification-service (PORT 3001)
```bash
cd services\notification-service
npm run dev
```

---

## QUICK TESTS (Terminal 4+)

### Health Checks
```bash
curl http://localhost:8002/health
curl http://localhost:8001/health
curl http://localhost:3001/health
```

### Create Expense
```bash
curl -X POST http://localhost:8002/expenses/ `
  -H "Content-Type: application/json" `
  -d '{"amount":100,"category":"Food","merchant":"Test"}'
```

### List Expenses
```bash
curl http://localhost:8002/expenses/
```

### Get Recommendations
```bash
curl -X POST http://localhost:8001/recommend `
  -H "Content-Type: application/json" `
  -d '{
    "user_id":"test",
    "age":28,
    "annual_income":"25L",
    "monthly_sip":5000,
    "risk_tolerance":"High",
    "investment_horizon":"10+yr",
    "investment_goals":["Wealth Growth"],
    "experience":"Intermediate"
  }'
```

---

## DATABASE QUERIES

### Check Users
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie `
  -c "SELECT id, email, name FROM users LIMIT 5;"
```

### Check Expenses
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie `
  -c "SELECT * FROM transactions ORDER BY created_at DESC LIMIT 5;"
```

### Check Tables
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "\dt"
```

### User Count
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie `
  -c "SELECT COUNT(*) FROM users;"
```

---

## TROUBLESHOOTING

### Port Already In Use
```bash
netstat -ano | findstr :8002
taskkill /PID <PID_NUMBER> /F
```

### Postgres Connection Issues
```bash
docker ps | findstr postgres
docker exec fingenie-postgres-1 pg_isready
```

### Check Python Venv
```bash
.\venv\Scripts\python.exe --version
.\venv\Scripts\pip.exe list | findstr fastapi
```

### Reinstall Dependencies
```bash
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### RUN Database Migration
```bash
cd services\expense-service
.\venv\Scripts\python.exe -m alembic upgrade head
```

---

## IMPORTANT CHECKLIST

- [ ] **Resume Supabase** → https://dashboard.supabase.com
- [ ] **Postgres running** → `docker ps | findstr postgres`
- [ ] **expense-service on 8002** → `curl http://localhost:8002/health`
- [ ] **mf-service on 8001** → `curl http://localhost:8001/health`
- [ ] **notification-service on 3001** → `curl http://localhost:3001/health`
- [ ] **Mobile env configured** → EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_FINGENIE_URL

---

## PORTS

| Service | Port | URL |
|---------|------|-----|
| expense-service | 8002 | http://localhost:8002 |
| mf-service | 8001 | http://localhost:8001 |
| notification-service | 3001 | http://localhost:3001 |
| web dashboard | 3000 | http://localhost:3000 |
| postgres | 5432 | localhost:5432 |
| redis | 6379 | localhost:6379 |

---

## COMMON ERRORS & FIXES

| Error | Fix |
|-------|-----|
| "Connection refused" | Check Postgres: `docker ps` |
| "Port 8002 in use" | Kill process: `taskkill /PID <id> /F` |
| "Auth 401" | Resume Supabase project |
| "No tables" | Run: `alembic upgrade head` |
| "ModuleNotFoundError" | `pip install -r requirements.txt` |
| "Cannot find module" | Check venv activated |

---

## ENVIRONMENT VARIABLES

### expense-service
```bash
DATABASE_URL=postgresql://fingenie:fingenie123@localhost:5432/fingenie
REDIS_URL=redis://localhost:6379
JWT_SECRET=fingenie_secret_key_change_in_production
```

### Mobile (.env)
```bash
EXPO_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=xxxxx
EXPO_PUBLIC_FINGENIE_URL=http://10.29.247.89:8002
```

---

## PRODUCTIVITY TIPS

1. **Keep 4 terminals open**: service-1, service-2, service-3, tests
2. **Use `--reload`** for auto-restart during development
3. **Check logs** immediately when things fail
4. **Test APIs** with curl before frontend
5. **Monitor database** with: `SELECT COUNT(*) FROM users;`
6. **Check memory** with: `Get-Process python | Select @{N='Mem(MB)';E={[math]::Round($_.WorkingSet/1MB)}}`

---

## DOCUMENTATION FILES

- **README.md** → Overview (5 min)
- **SETUP_COMPLETE.md** → Detailed setup (20 min)
- **LOCAL_DEV_GUIDE.md** → Full guide (reference)
- **PERFORMANCE_OPTIMIZATION.md** → Tuning (reference)
- **http://localhost:8002/docs** → API docs (interactive)

---

**Last Updated:** April 3, 2026  
**Status:** Ready for Local Testing ✅
