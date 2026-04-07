import re

def parse_expense_message(text: str) -> dict | None:
    """
    Parses messages like:
    - "spent 250 on lunch at zomato"
    - "paid 1200 for electricity"
    - "250 zomato food"
    """
    text = text.lower().strip()
    
    # Extract amount (supports ₹, rs, inr prefixes)
    amount_match = re.search(r'(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)', text)
    if not amount_match:
        return None
    amount = float(amount_match.group(1))
    
    # Extract merchant (after "at", "from", "@")
    merchant_match = re.search(r'(?:at|from|@|to)\s+([a-z0-9 ]+?)(?:\s|$)', text)
    merchant = merchant_match.group(1).strip().title() if merchant_match else "Unknown"
    
    # Extract description (after "on", "for")
    desc_match = re.search(r'(?:on|for)\s+([a-z ]+?)(?:\s+at|\s+from|$)', text)
    description = desc_match.group(1).strip() if desc_match else text
    
    return {
        "amount": amount,
        "merchant": merchant,
        "description": description,
        "raw": text
    }