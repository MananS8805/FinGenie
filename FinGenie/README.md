# FinGenie - Complete Fintech Platform

[![Status](https://img.shields.io/badge/status-development-yellow)]()
[![License](https://img.shields.io/badge/license-MIT-blue)]()

A comprehensive **multi-platform fintech application** with expense tracking, investment recommendations, and real-time notifications.

## 🌟 Features

### 💰 Expense Management
- Track spending across all channels (manual, OCR, WhatsApp)
- Auto-categorize expenses with ML
- Set & monitor budgets by category
- Real-time notifications on budget exceeded

### 🎯 Investment Advisor
- AI-powered mutual fund recommendations
- 14,171+ Indian MF schemes analyzed
- Vector-based similarity matching
- Risk-aligned portfolio suggestions

### 🔔 Real-time Notifications
- WebSocket-based updates
- Instant alerts on budget/expense events
- Multi-device sync

### 📱 Multi-Platform
- **Mobile**: React Native + Expo (iOS/Android)
- **Web**: React + Vite + Tailwind
- **Backend**: FastAPI microservices

### 🔐 Authentication
- Unified Supabase auth across all apps
- Email/password + OTP support
- Secure JWT tokens

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│           Frontend Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────┐  │
│  │ Web (React)  │  │ Mobile(Expo) │  │FinMentor │  │
│  └──────────────┘  └──────────────┘  └──────────┘  │
└─────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────┐
│       Authentication (Supabase)                      │
└─────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────┐
│           Microservices                              │
│  ┌──────────────┐  ┌──────────┐  ┌──────────────┐  │
│  │   expense    │  │   mf     │  │ notification │  │
│  │   service    │  │ service  │  │  service     │  │
│  │  (FastAPI)   │  │(FastAPI) │  │  (Node.js)   │  │
│  └──────────────┘  └──────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────┐
│       Data Layer (Docker)                            │
│  ┌──────────────┐  ┌──────┐  ┌──────────────────┐  │
│  │  PostgreSQL  │  │Redis │  │ Kafka (optional) │  │
│  └──────────────┘  └──────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Docker Desktop
- Python 3.10+
- Node.js 18+
- npm

### 1️⃣ Initialize (One-time setup)
```bash
cd c:\Users\manan\Desktop\project\FinGeni\FinGenie

# Check if everything is ready
.\start-all.ps1

# You should see all services listed and ready to start
```

### 2️⃣ Start Backend Services

**Open 3 PowerShell terminals and run:**

**Terminal 1 - Expense Service (Critical)**
```bash
cd services\expense-service
$env:DATABASE_URL = "postgresql://fingenie:fingenie123@localhost:5432/fingenie"
$env:REDIS_URL = "redis://localhost:6379"
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
```

**Terminal 2 - Recommendation Engine**
```bash
cd mf_recommendation
.\mf_env\Scripts\python.exe api.py
```

**Terminal 3 - Notifications**
```bash
cd services\notification-service
npm run dev
```

### 3️⃣ Start Frontend

**Terminal 4 - Web Dashboard**
```bash
cd expense_tracker_and_frontend
npm run dev
# Opens http://localhost:5173
```

**Terminal 5 - Mobile (Expo)**
```bash
cd mobile
npm start
# Scan QR code with Expo Go
```

### 4️⃣ Resume Supabase (Important!)
Go to: https://dashboard.supabase.com
- Find your project
- Click **Resume** if paused
- Verify status shows **Active**

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| [LOCAL_DEV_GUIDE.md](LOCAL_DEV_GUIDE.md) | Complete local development guide |
| [PERFORMANCE_OPTIMIZATION.md](PERFORMANCE_OPTIMIZATION.md) | Performance tuning & optimization |
| [API Docs](#api-documentation) | REST API reference |

---

## 🔌 API Documentation

### Expense Service (Port 8002)

#### Create Expense
```bash
POST /expenses/
{
  "amount": 123.45,
  "category": "Food",
  "merchant": "Restaurant",
  "notes": "Team lunch"
}
```

#### List Expenses
```bash
GET /expenses/?skip=0&limit=100
```

### Recommendation Service (Port 8001)

#### Get Fund Recommendations
```bash
POST /recommend
{
  "user_id": "user_123",
  "age": 28,
  "annual_income": "25L",
  "monthly_sip": 5000,
  "risk_tolerance": "High",
  "investment_horizon": "10+yr",
  "investment_goals": ["Wealth Growth"],
  "experience": "Intermediate"
}

Response:
{
  "recommendations": [
    {
      "rank": 1,
      "scheme_code": "0P0000AAAA",
      "scheme_name": "Fund Name",
      "match_score": 0.95,
      "reason": "High growth potential matching your risk profile"
    }
  ]
}
```

---

## 🗄️ Database Schema

### Tables Created

```sql
-- User Core
users (id, email, password_hash, name, phone, created_at)
user_profiles (id, user_id, age, income_bracket, risk_tolerance)

-- Expenses
transactions (id, user_id, amount, category, merchant, date)
budgets (id, user_id, category, monthly_limit)

-- Investments
mf_schemes (scheme_code, scheme_name, nav, cagr_3y, cagr_5y)
mf_holdings (id, user_id, scheme_code, units, invested_amount)
```

---

## 🔧 Troubleshooting

### Services Won't Start

**Check Docker**
```bash
docker ps | grep fingenie
# Should show postgres + redis running
```

**Check Python venvs**
```bash
# expense-service
.\services\expense-service\venv\Scripts\python.exe --version

# mf-recommendation
.\mf_recommendation\mf_env\Scripts\python.exe --version
```

**Check database**
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -c "\dt"
# Should show 6 tables
```

### Auth Failing

**Check Supabase**
1. Go to https://dashboard.supabase.com
2. Verify project is **resumed** (not paused)
3. Check `EXPO_PUBLIC_SUPABASE_URL` in mobile/.env

### Port Conflicts

```bash
# Find what's using port 8002
netstat -ano | findstr :8002

# Kill it
taskkill /PID <PID> /F
```

---

## 📊 Performance Stats

| Component | Latency | Status |
|-----------|---------|--------|
| Auth | < 100ms | ✅ Supabase |
| Create Expense | < 200ms | ✅ Optimized |
| Get Recommendations | < 500ms | ✅ Cached |
| Notifications | Real-time | ✅ WebSocket |
| DB Queries | < 50ms | ✅ Indexed |

---

## 🚀 Deployment Roadmap

- [ ] **Week 1**: Local development setup ✅
- [ ] **Week 2**: Performance optimizations ✅
- [ ] **Week 3**: Mobile app testing
- [ ] **Week 4**: Payment gateway (Razorpay)
- [ ] **Week 5**: Broker API (ZERODHA)
- [ ] **Week 6**: Production deployment

---

## 🔐 Environment Variables

### Backend (.env)
```bash
# services/expense-service/.env
DATABASE_URL=postgresql://fingenie:fingenie123@localhost:5432/fingenie
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_secret_key

# mf_recommendation/.env
DATABASE_URL=postgresql://fingenie:fingenie123@localhost:5432/fingenie
```

### Mobile (.env)
```bash
# mobile/.env
EXPO_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=xxxxx
EXPO_PUBLIC_FINGENIE_URL=http://10.29.247.89:8002
```

---

## 🛠️ Technology Stack

### Backend
- **Language**: Python 3.10+
- **Frameworks**: FastAPI, Flask
- **Database**: PostgreSQL 16, Redis 7
- **ORM**: SQLAlchemy

### Frontend
- **Web**: React 19, Vite, Tailwind CSS
- **Mobile**: React Native, Expo
- **State**: Zustand, React Query

### DevOps
- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **CI/CD**: GitHub Actions (upcoming)

### AI/ML
- **Recommendations**: Scikit-learn, FAISS
- **NLP**: Ollama, LLMs
- **ML Ops**: Model versioning

---

## 🤝 Contributing

1. Create a feature branch
2. Make changes
3. Test locally with `./start-all.ps1`
4. Submit pull request

---

## 📝 License

MIT

---

## ❓ Questions?

Check the documentation or open an issue.

**Main Docs**: [LOCAL_DEV_GUIDE.md](LOCAL_DEV_GUIDE.md)  
**Performance**: [PERFORMANCE_OPTIMIZATION.md](PERFORMANCE_OPTIMIZATION.md)  
**API**: http://localhost:8002/docs (when service running)

---

**Status**: Development Phase ✅ Ready for Local Testing
