# FinGenie Local Development Guide

## 📋 Quick Start (5 minutes)

### Prerequisites
- ✓ Docker Desktop running
- ✓ Python 3.10+
- ✓ Node.js 18+
- ✓ npm

### Step 0: Verify Setup
```bash
# Run this once from project root
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie
.\start-all.ps1
```

This will:
- ✅ Check Docker status
- ✅ Verify Postgres running
- ✅ Confirm database schema created
- ✅ Show service startup commands

---

## 🚀 Running Services (Choose One Strategy)

### Strategy A: Multiple Terminal Windows (Recommended for Development)

**Terminal 1 - Notification Service**
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie\services\notification-service
npm run dev
# Output: listening on port 3001
```

**Terminal 2 - Recommendation Engine**
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie\mf_recommendation
.\mf_env\Scripts\python.exe api.py
# Output: listening on port 8001
```

**Terminal 3 - Expense Service (CRITICAL)**
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie\services\expense-service
$env:DATABASE_URL = "postgresql://fingenie:fingenie123@localhost:5432/fingenie"
$env:REDIS_URL = "redis://localhost:6379"
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
# Output: listening on http://localhost:8002
```

**Terminal 4 - Web Frontend**
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie\expense_tracker_and_frontend
npm run dev
# Output: http://localhost:5173
```

**Terminal 5 - Mobile App (Expo)**
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie\mobile
npm start
# Scan QR code with Expo Go on phone
```

---

### Strategy B: PowerShell Script (Auto-start all)
```powershell
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie
.\start-all.ps1 -Background
```

---

## 🔐 Before Testing: Resume Supabase Project

**Critical:** If auth is failing with 401 errors:

1. Go to: https://dashboard.supabase.com
2. Find your project
3. Click **Resume** if it shows as paused
4. Verify the project status shows **Active**

---

## 🧪 Testing the Complete Flow

### 1. Health Checks (Network Connectivity)
```bash
# Terminal 6 - Test all services
curl http://localhost:3001/health
# Should return: {"status":"ok","service":"notification-service"}

curl http://localhost:8001/health
# Should return: {"status":"ok","service":"mf-service"}

curl http://localhost:8002/health
# Should return: {"status":"ok","service":"expense-service"}
```

### 2. Database Health
```bash
# Check users table
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "SELECT COUNT(*) FROM users;"
# Should return: 0 (no users yet)

# Check all tables exist
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "\dt"
# Should show 7 relations (6 tables + alembic_version)
```

### 3. Expense API Test
```bash
# Create a test expense (requires auth in production, but works without in dev)
curl -X POST http://localhost:8002/expenses/ \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 123.45,
    "category": "Food",
    "merchant": "Pizza Place",
    "notes": "Team lunch"
  }'

# List expenses
curl http://localhost:8002/expenses/
```

### 4. Recommendation Engine Test
```bash
curl -X POST http://localhost:8001/recommend \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test_user",
    "age": 28,
    "annual_income": "25L",
    "monthly_sip": 5000,
    "risk_tolerance": "High",
    "investment_horizon": "10+yr",
    "investment_goals": ["Wealth Growth"],
    "experience": "Intermediate"
  }'

# Should return top 10 fund recommendations with match scores
```

### 5. Full Auth + Expense Flow (Mobile/Web)

**On Mobile (Expo Go):**
1. Open FinGenie app
2. **Register** with new email
   - Email: `test@example.com`
   - Password: `Test123!`
   - Name: `Test User`
   - Phone: `9999999999`
3. **Verify** user was created in Postgres:
   ```bash
   docker exec fingenie-postgres-1 psql -U fingenie -d fingenie \
     -c "SELECT id, email, name FROM users WHERE email='test@example.com';"
   ```
4. **Create expense** from mobile app
5. **Check** it was recorded in DB:
   ```bash
   docker exec fingenie-postgres-1 psql -U fingenie -d fingenie \
     -c "SELECT * FROM transactions ORDER BY created_at DESC LIMIT 1;"
   ```

---

## 🔍 Debugging

### Check Service Logs

**FastAPI (expense-service)**
- Logs appear in terminal 3
- For more detail, add `--log-level debug`

**Node services**
- Output appears in their respective terminals
- Use VS Code debugger: `F5` after setting breakpoint

### Database Connection Issues
```bash
# Test Postgres connection directly
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "SELECT 1"
# Should return: 1

# Check current connections
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie \
  -c "SELECT count(*) FROM pg_stat_activity;"
```

### Redis Connection
```bash
docker exec fingenie-postgres-1 redis-cli ping
# Should return: PONG
```

### Port Conflicts
```bash
# Check if ports are in use
netstat -ano | findstr :3001
netstat -ano | findstr :8001
netstat -ano | findstr :8002

# Kill process on port (Windows)
taskkill /PID <PID> /F
```

---

## 📊 Performance Monitoring

### Monitor Database Pool
```python
# Add this to expense-service for real-time monitoring
from sqlalchemy import event

@event.listens_for(engine, "pool_checkout")
def receive_pool_checkout(dbapi_conn, pool, checkedout):
    print(f"Pool size: {pool.size()}, Checked out: {pool.checkedout()}")
```

### Check Service Memory Usage
```bash
# Windows Task Manager
tasklist /v | findstr python
tasklist /v | findstr node

# Or use PowerShell
Get-Process python | Select-Object ProcessName, @{Name='Memory(MB)';Expression={[math]::Round($_.WorkingSet/1MB)}}
```

### Profile API Endpoints
```bash
# Add this query parameter to see response time
curl http://localhost:8002/health
# Check X-Process-Time header in response
```

---

## 🐛 Common Issues & Fixes

### Issue: "Database connection refused"
**Solution:**
```bash
# Check Postgres is running
docker ps | grep postgres
# Should show fingenie-postgres-1

# If not running:
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie
docker compose up -d postgres
```

### Issue: "Auth failing with 401"
**Solution:**
1. Check Supabase project is **resumed**
2. Verify `EXPO_PUBLIC_SUPABASE_URL` in mobile/.env matches Supabase dashboard
3. Check `EXPO_PUBLIC_SUPABASE_ANON_KEY` is correct

### Issue: "expense-service won't start"
**Solution:**
```bash
# Check Python packages installed
cd services\expense-service
.\venv\Scripts\pip.exe list | findstr fastapi
# Should show: fastapi 0.111.0 (or similar)

# If missing, reinstall:
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Issue: "No tables in database"
**Solution:**
```bash
# Run migrations
cd services\expense-service
.\venv\Scripts\python.exe -m alembic upgrade head

# Verify:
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "\dt"
```

### Issue: "Port already in use"
**Solution:**
```bash
# Find process using port 8002
netstat -ano | findstr :8002

# Kill it
taskkill /PID <PID_NUMBER> /F

# Or change port:
.\venv\Scripts\python.exe -m uvicorn app.main:app --port 8003
```

---

## 📈 Performance Tips

### 1. Optimize queries in development
```python
# View actual SQL being executed
import logging
logging.basicConfig()
logging.getLogger('sqlalchemy.engine').setLevel(logging.INFO)
```

### 2. Cache responses in Redis
```python
from app.services.cache import cache_response

@router.get("/schemes/{code}")
@cache_response(ttl=3600)  # Cache for 1 hour
def get_scheme(code: str):
    return db.query(MFScheme).filter(MFScheme.scheme_code == code).first()
```

### 3. Use async for I/O operations
```python
import asyncio
asyncio.create_task(send_notification_async(user_id))
```

### 4. Profile under load
```bash
# Install locust
pip install locust

# Create loadtest.py and run:
locust -f loadtest.py --host=http://localhost:8002
```

---

## 🚢 Next Steps

After everything is running locally:

1. **Test on physical phone** (connects via LAN IP 10.29.247.89:8002)
2. **Verify wallet sync** between FinMentor and FinGenie
3. **Enable OCR** for receipt scanning
4. **Deploy notification service** to production
5. **Set up CI/CD** pipeline

---

## 📚 Documentation

- [Architecture Overview](ARCHITECTURE.md)
- [Performance Optimization](PERFORMANCE_OPTIMIZATION.md)
- [API Documentation](http://localhost:8002/docs)
- [Database Schema](services/expense-service/alembic/versions)

---

## ✅ Checklist Before Going to Production

- [ ] All services start cleanly without errors
- [ ] Database connection pooling working
- [ ] Auth flow works end-to-end on phone
- [ ] Expense creation + retrieval works
- [ ] Recommendations engine responds < 500ms
- [ ] Notifications send in real-time
- [ ] Response compression enabled
- [ ] Database indexes created
- [ ] Load test passed (100+ concurrent users)
- [ ] Error rates < 0.1%
- [ ] Memory usage stable

---

**Questions?** See [PERFORMANCE_OPTIMIZATION.md](PERFORMANCE_OPTIMIZATION.md) or check service logs.
