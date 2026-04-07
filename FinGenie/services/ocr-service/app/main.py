from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import pytesseract
from PIL import Image
import io
import re
import os
from dotenv import load_dotenv

load_dotenv()

pytesseract.pytesseract.tesseract_cmd = os.getenv("TESSERACT_PATH")

app = FastAPI(title="FinGenie OCR Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def extract_amount(text: str) -> float | None:
    patterns = [
        r'eat.in\s+total\s+(\d+(?:\.\d{2})?)',
        r'grand\s+total\s*:?\s*(\d+(?:\.\d{2})?)',
        r'total\s+amount\s*:?\s*(\d+(?:\.\d{2})?)',
        r'(?<!\w)total\s*:?\s*(\d+(?:\.\d{2})?)',
        r'(?:rs|inr|₹)\s*(\d+(?:\.\d{2})?)',
        r'(\d{3,}(?:\.\d{2})?)',
    ]
    for pattern in patterns:
        match = re.search(pattern, text.lower())
        if match:
            return float(match.group(1))
    return None

def extract_merchant(text: str) -> str | None:
    skip_keywords = ['duplicate', '***', 'your order', 'order number', 'invoice', 'tax']
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    for line in lines:
        if not any(kw in line.lower() for kw in skip_keywords) and len(line) > 3:
            return line[:50]
    return None
def extract_date(text: str) -> str | None:
    patterns = [
        r'\d{2}/\d{2}/\d{4}',
        r'\d{2}-\d{2}-\d{4}',
        r'\d{4}-\d{2}-\d{2}',
    ]
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            return match.group(0)
    return None

@app.get("/health")
def health():
    return {"status": "ok", "service": "ocr-service"}

@app.post("/ocr/parse")
async def parse_receipt(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    image = Image.open(io.BytesIO(contents))

    text = pytesseract.image_to_string(image)

    amount = extract_amount(text)
    merchant = extract_merchant(text)
    date = extract_date(text)

    return {
        "raw_text": text,
        "extracted": {
            "merchant": merchant,
            "amount": amount,
            "date": date,
        },
        "confidence": "high" if amount and merchant else "low"
    }

class ConfirmReceiptRequest(BaseModel):
    merchant: Optional[str] = None
    amount: float
    date: Optional[str] = None
    notes: Optional[str] = None
    user_id: str

@app.post("/ocr/confirm")
async def confirm_receipt(data: ConfirmReceiptRequest):
    import httpx
    
    expense_payload = {
        "amount": data.amount,
        "merchant": data.merchant,
        "notes": data.notes,
        "source": "ocr",
        "date": data.date
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{os.getenv('EXPENSE_SERVICE_URL')}/expenses/?user_id={data.user_id}",
            json=expense_payload
        )

    if response.status_code != 200:
        raise HTTPException(status_code=500, detail="Failed to create expense")

    return {
        "message": "Expense created successfully",
        "expense": response.json()
    }