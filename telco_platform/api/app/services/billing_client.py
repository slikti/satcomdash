import os

class BillingClient:
    def __init__(self):
        self.base = os.getenv("BGBILLING_BASE_URL", "http://bgbilling.local")
        self.token = os.getenv("BGBILLING_TOKEN", "stub")

    def get_contract(self, number: str):
        # TODO: replace with real requests to BGBilling web API
        return {"number": number, "status": "ACTIVE", "paid_till": "2025-12-31", "stub": True}

    def get_balance(self, number: str):
        return {"number": number, "balance": 123.45, "currency": "RUB", "stub": True}
