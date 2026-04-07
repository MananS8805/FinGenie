# FinGenie Performance Optimization Guide
# Local Development Setup

## Database Connection Pooling

### expense-service (SQLAlchemy) Optimization
```python
# app/models/base.py - REPLACE with optimized config
from sqlalchemy import create_engine
from sqlalchemy.pool import QueuePool
import os

DATABASE_URL = os.getenv("DATABASE_URL")

# Optimized pool for development
engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    pool_size=20,              # Connections to maintain
    max_overflow=40,           # Extra connections allowed
    pool_pre_ping=True,        # Verify connections before reuse
    pool_recycle=3600,         # Recycle connections after 1 hour
    echo=False                 # Disable SQL logging in production
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()
```

## Caching Strategy

### Redis Configuration
```python
# services/expense-service/app/services/cache.py
import redis
from functools import wraps
import json

redis_client = redis.Redis(
    host='localhost',
    port=6379,
    db=0,
    decode_responses=True,
    socket_connect_timeout=5,
    socket_keepalive=True,
    health_check_interval=30
)

def cache_response(ttl=300):
    """Cache API responses for performance"""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            cache_key = f"{func.__name__}:{str(args)}:{str(kwargs)}"
            
            # Try cache first
            cached = redis_client.get(cache_key)
            if cached:
                return json.loads(cached)
            
            # Compute and cache
            result = func(*args, **kwargs)
            redis_client.setex(cache_key, ttl, json.dumps(result))
            return result
        return wrapper
    return decorator
```

## AsyncIO for Concurrent Operations

### Async expense creation with notifications
```python
# services/expense-service/app/routers/expenses.py
import asyncio
import httpx

@router.post("/")
async def create_expense(expense: ExpenseCreate, user_id: str):
    # Create expense
    db_expense = ... # create transaction
    
    # Send notification asynchronously
    asyncio.create_task(notify_user(user_id, db_expense))
    
    return db_expense

async def notify_user(user_id: str, expense):
    async with httpx.AsyncClient() as client:
        # Non-blocking notification
        await client.post(
            "http://localhost:3001/notify/expense",
            json={"user_id": user_id, "expense": expense.dict()}
        )
```

## Query Optimization

### Indexes for Common Queries
```sql
-- Run these on Postgres for faster queries

-- User transactions lookup by date range
CREATE INDEX idx_transactions_user_date 
ON transactions(user_id, date DESC);

-- Expense category filtering
CREATE INDEX idx_transactions_category 
ON transactions(user_id, category);

-- MF holdings lookup
CREATE INDEX idx_mf_holdings_user 
ON mf_holdings(user_id);

-- Budget queries
CREATE INDEX idx_budgets_user 
ON budgets(user_id);

-- Alembic version tracking
CREATE INDEX idx_alembic_version 
ON alembic_version(version_num);
```

Run these in Docker:
```bash
docker exec fingenie-postgres-1 psql -U fingenie -d fingenie -f /path/to/optimizations.sql
```

## APIResponse Optimization

### Pagination for large datasets
```python
from fastapi import Query

@router.get("/expenses")
def list_expenses(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, le=1000),
    user_id: str = None
):
    """Paginated expense list"""
    query = db.query(Transaction)
    if user_id:
        query = query.filter(Transaction.user_id == user_id)
    
    return query.offset(skip).limit(limit).all()
```

### Response compression
```python
from fastapi.middleware.gzip import GZIPMiddleware

app = FastAPI()
app.add_middleware(GZIPMiddleware, minimum_size=1000)
```

## Monitoring & Profiling

### FastAPI Performance Monitoring
```bash
# Install profiler
pip install py-spy

# Profile running service
py-spy record -o profile.svg --pid <PID>

# View profile
open profile.svg
```

### Slow Query Detection
```python
# Enable in app/main.py
import logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.INFO)
```

## Memory Optimization

### Service-specific limits
```dockerfile
# Docker compose - Add memory limits
services:
  postgres:
    image: postgres:16
    mem_limit: 2g
    
  redis:
    image: redis:7.2
    mem_limit: 512m
```

## Load Testing

### Locust load testing
```bash
pip install locust
```

Create `locustfile.py`:
```python
from locust import HttpUser, task, between

class FinGenieUser(HttpUser):
    wait_time = between(1, 5)
    
    @task(3)
    def create_expense(self):
        self.client.post("/expenses/", json={
            "amount": 100,
            "category": "Food"
        })
    
    @task(1)
    def list_expenses(self):
        self.client.get("/expenses/")

if __name__ == "__main__":
    import subprocess
    subprocess.call(["locust", "-f", __file__])
```

Run: `locust -f locustfile.py --host=http://localhost:8002`

## Production Checklist

- [ ] Database indexes created
- [ ] Connection pooling configured
- [ ] Redis caching enabled
- [ ] API rate limiting added
- [ ] Async operations for I/O
- [ ] Response compression enabled
- [ ] Load testing passed
- [ ] Slow queries identified & fixed
- [ ] Memory limits set
- [ ] Error rates < 0.1%
- [ ] Response time < 500ms (p95)

## Local Development Recommendations

1. **Use debug=False** in production, True only in development
2. **Enable query caching** for frequently accessed data
3. **Use connection pooling** to reduce overhead
4. **Monitor slow queries** with SQLAlchemy echo
5. **Profile startup time** to identify bottlenecks
6. **Asset compression** for frontend delivery
7. **Rate limiting** on public APIs
