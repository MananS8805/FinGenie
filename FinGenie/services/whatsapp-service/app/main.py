from fastapi import FastAPI, Form, Request
from fastapi.responses import PlainTextResponse
import httpx
from app.parser import parse_expense_message
from app.twilio_client import send_whatsapp_reply
import os
from dotenv import load_dotenv
from urllib.parse import quote

load_dotenv()
app = FastAPI()

EXPENSE_SERVICE_URL = os.getenv("EXPENSE_SERVICE_URL", "http://localhost:8002")

@app.post("/webhook/whatsapp", response_class=PlainTextResponse)
async def whatsapp_webhook(
    From: str = Form(...),
    Body: str = Form(...),
):
    phone = From.replace("whatsapp:", "").strip()
    parsed = parse_expense_message(Body)
    
    if not parsed:
        send_whatsapp_reply(From, "Sorry, I couldn't understand that. Try: 'spent 250 at Zomato'")
        return "ok"
    
    # Look up user by phone number
    async with httpx.AsyncClient(timeout=10.0) as client:
        user_resp = await client.get(f"{EXPENSE_SERVICE_URL}/users/by-phone/{quote(phone, safe='')}")
        if user_resp.status_code != 200:
            send_whatsapp_reply(From, "Your phone isn't registered on FinGenie. Please sign up first.")
            return "ok"
        user_id = user_resp.json()["id"]
        
        # Auto-categorise
        cat_resp = await client.post(
            f"{EXPENSE_SERVICE_URL}/expenses/categorise",
            json={"description": parsed["description"], "merchant": parsed["merchant"]}
        )
        category = cat_resp.json().get("category", "Other") if cat_resp.status_code == 200 else "Other"
        
        # Save expense
        expense_resp = await client.post(
            f"{EXPENSE_SERVICE_URL}/expenses/?user_id={user_id}",
            json={
                "amount": parsed["amount"],
                "merchant": parsed["merchant"],
                "category": category,
                "source": "whatsapp",
                "notes": parsed["raw"]
            }
        )
    
    if expense_resp.status_code in (200, 201):
        send_whatsapp_reply(
            From,
            f"✅ Logged ₹{parsed['amount']:.0f} at {parsed['merchant']} under *{category}*"
        )
    else:
        send_whatsapp_reply(From, "Sorry, couldn't save the expense. Please try again.")
    
    return "ok"

@app.get("/health")
def health():
    return {"status": "ok", "service": "whatsapp-service"}