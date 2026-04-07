from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from dotenv import load_dotenv
from app.routers.expenses import router as expenses_router
from app.routers.budgets import router as budgets_router
from app.routers.users import router as users_router 

load_dotenv()

app = FastAPI(title="FinGenie Expense Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.include_router(expenses_router)
app.include_router(budgets_router)
app.include_router(users_router) 

@app.get("/health")
def health():
    return {"status": "ok", "service": "expense-service"}