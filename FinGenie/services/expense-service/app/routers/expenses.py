from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.base import get_db
from app.models.models import Transaction
from app.services.categoriser import categoriser
import httpx
import os

router = APIRouter(prefix="/expenses", tags=["expenses"])

class ExpenseCreate(BaseModel):
    amount: float
    category: Optional[str] = None
    merchant: Optional[str] = None
    date: Optional[datetime] = None
    source: Optional[str] = "manual"
    notes: Optional[str] = None

class ExpenseResponse(BaseModel):
    id: str
    user_id: str
    amount: float
    category: str
    merchant: Optional[str]
    date: datetime
    source: str
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class CategoriseRequest(BaseModel):
    description: str
    merchant: Optional[str] = None

@router.post("/", response_model=ExpenseResponse)
def create_expense(expense: ExpenseCreate, user_id: str, db: Session = Depends(get_db)):
    # Auto-categorise if no category provided
    category = expense.category
    if not category:
        text = f"{expense.merchant or ''} {expense.notes or ''}"
        category = categoriser.categorise(text)

    db_expense = Transaction(
        user_id=user_id,
        amount=expense.amount,
        category=category,
        merchant=expense.merchant,
        date=expense.date or datetime.utcnow(),
        source=expense.source,
        notes=expense.notes
    )
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)

    try:
        with httpx.Client() as client:
            client.post(
                "http://localhost:3001/notify/expense",
                json={
                    "user_id": user_id,
                    "expense": {
                        "id": db_expense.id,
                        "amount": db_expense.amount,
                        "category": db_expense.category,
                        "merchant": db_expense.merchant,
                        "date": str(db_expense.date)
                    }
                },
                timeout=2.0
            )
    except Exception:
        pass  # Don't f
    return db_expense

@router.get("/", response_model=List[ExpenseResponse])
def get_expenses(user_id: str, skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    expenses = db.query(Transaction).filter(
        Transaction.user_id == user_id
    ).order_by(Transaction.date.desc()).offset(skip).limit(limit).all()
    return expenses

@router.get("/summary")
def get_summary(user_id: str, db: Session = Depends(get_db)):
    transactions = db.query(Transaction).filter(Transaction.user_id == user_id).all()
    
    if not transactions:
        return {"total": 0, "by_category": {}, "count": 0}
    
    total = sum(t.amount for t in transactions)
    by_category = {}
    for t in transactions:
        by_category[t.category] = by_category.get(t.category, 0) + t.amount

    return {
        "total": round(total, 2),
        "by_category": {k: round(v, 2) for k, v in by_category.items()},
        "count": len(transactions)
    }

@router.delete("/{expense_id}")
def delete_expense(expense_id: str, user_id: str, db: Session = Depends(get_db)):
    expense = db.query(Transaction).filter(
        Transaction.id == expense_id,
        Transaction.user_id == user_id
    ).first()
    
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    db.delete(expense)
    db.commit()
    return {"message": "Expense deleted successfully"}


@router.post("/categorise")
def categorise_expense(req: CategoriseRequest):
    text = f"{req.merchant or ''} {req.description}"
    category = categoriser.categorise(text)
    return {"category": category}