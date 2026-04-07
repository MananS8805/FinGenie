from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from app.routers.recommend import router as recommend_router
import os

load_dotenv()

app = FastAPI(title="FinGenie MF Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recommend_router)

@app.get("/health")
def health():
    return {"status": "ok", "service": "mf-service"}

@app.get("/")
def root():
    return {"message": "FinGenie MF Service running"}