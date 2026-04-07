from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.base import get_db
from app.models.models import Budget, Transaction

router = APIRouter(prefix="/budgets", tags=["budgets"])

class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float

class BudgetResponse(BaseModel):
    id: str
    user_id: str
    category: str
    monthly_limit: float
    created_at: datetime

    class Config:
        from_attributes = True

class BudgetStatus(BaseModel):
    category: str
    monthly_limit: float
    spent: float
    remaining: float
    percentage_used: float
    status: str  # ok | warning | exceeded

@router.post("/", response_model=BudgetResponse)
def create_budget(budget: BudgetCreate, user_id: str, db: Session = Depends(get_db)):
    # Check if budget for this category already exists
    existing = db.query(Budget).filter(
        Budget.user_id == user_id,
        Budget.category == budget.category
    ).first()

    if existing:
        existing.monthly_limit = budget.monthly_limit
        db.commit()
        db.refresh(existing)
        return existing

    db_budget = Budget(
        user_id=user_id,
        category=budget.category,
        monthly_limit=budget.monthly_limit
    )
    db.add(db_budget)
    db.commit()
    db.refresh(db_budget)
    return db_budget

@router.get("/", response_model=List[BudgetResponse])
def get_budgets(user_id: str, db: Session = Depends(get_db)):
    return db.query(Budget).filter(Budget.user_id == user_id).all()

@router.get("/status")
def get_budget_status(user_id: str, db: Session = Depends(get_db)):
    budgets = db.query(Budget).filter(Budget.user_id == user_id).all()

    if not budgets:
        return []

    # Get current month transactions
    now = datetime.utcnow()
    start_of_month = datetime(now.year, now.month, 1)

    transactions = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.date >= start_of_month
    ).all()

    # Sum spending per category
    spending = {}
    for t in transactions:
        spending[t.category] = spending.get(t.category, 0) + t.amount

    result = []
    for budget in budgets:
        spent = round(spending.get(budget.category, 0), 2)
        remaining = round(budget.monthly_limit - spent, 2)
        percentage = round((spent / budget.monthly_limit) * 100, 1) if budget.monthly_limit > 0 else 0

        if percentage >= 100:
            status = "exceeded"
        elif percentage >= 80:
            status = "warning"
        else:
            status = "ok"

        result.append({
            "category": budget.category,
            "monthly_limit": budget.monthly_limit,
            "spent": spent,
            "remaining": remaining,
            "percentage_used": percentage,
            "status": status
        })

    return result

@router.delete("/{budget_id}")
def delete_budget(budget_id: str, user_id: str, db: Session = Depends(get_db)):
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == user_id
    ).first()

    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")

    db.delete(budget)
    db.commit()
    return {"message": "Budget deleted successfully"}