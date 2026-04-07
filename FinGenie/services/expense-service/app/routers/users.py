from fastapi import APIRouter, HTTPException, Path
from sqlalchemy.orm import Session
from pydantic import BaseModel
from fastapi import Depends
from app.models.base import get_db
from app.models.models import User
from typing import Optional

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/by-phone/{phone:path}")
def get_user_by_phone(phone: str, db: Session = Depends(get_db)):
    print(f"DEBUG received phone: '{phone}'")
    # normalize
    if not phone.startswith("+"):
        phone = "+" + phone
    print(f"DEBUG normalized phone: '{phone}'")
    all_users = db.query(User).all()
    print(f"DEBUG all phones in db: {[u.phone for u in all_users]}")
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user.id, "name": user.name, "email": user.email, "phone": user.phone}

class UserCreate(BaseModel):
    id: str
    email: str
    name: str
    phone: Optional[str] = None
    password_hash: Optional[str] = None

@router.post("/")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    # Check if already exists
    existing = db.query(User).filter(User.id == user.id).first()
    if existing:
        return {"id": existing.id, "name": existing.name, "email": existing.email}
    
    db_user = User(
        id=user.id,
        email=user.email,
        name=user.name,
        phone=user.phone,
        password_hash=user.password_hash
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return {"id": db_user.id, "name": db_user.name, "email": db_user.email, "phone": db_user.phone}

@router.get("/by-email/{email}")
def get_user_by_email(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "id": user.id, 
        "name": user.name, 
        "email": user.email, 
        "phone": user.phone,
        "password_hash": user.password_hash
    }