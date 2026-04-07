from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from recommendation_model import RecommendationEngine, UserProfile

router = APIRouter(prefix="/mf", tags=["recommendations"])

# Load engine once at startup
DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data", "mf_full_dataset_final.csv")
engine = RecommendationEngine(DATA_PATH)

class UserProfileRequest(BaseModel):
    user_id: str
    age: int
    annual_income: str
    monthly_sip: int
    risk_tolerance: str
    investment_horizon: str
    investment_goals: List[str]
    experience: str
    fresh_data: bool = False
    fresh_top_k: int = 50
    fresh_timeout_s: int = 8

@router.post("/recommend")
def recommend(profile: UserProfileRequest):
    try:
        user_profile = UserProfile(
            user_id=profile.user_id,
            age=profile.age,
            annual_income=profile.annual_income,
            monthly_sip=profile.monthly_sip,
            risk_tolerance=profile.risk_tolerance,
            investment_horizon=profile.investment_horizon,
            investment_goals=profile.investment_goals,
            experience=profile.experience
        )
        recommendations = engine.recommend(
            user_profile,
            top_n=10,
            fresh_data=profile.fresh_data,
            fresh_top_k=profile.fresh_top_k,
            fresh_timeout_s=profile.fresh_timeout_s,
        )
        return {"recommendations": recommendations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/health")
def health():
    return {"status": "ok", "schemes_loaded": len(engine.df_schemes)}