from fastapi import APIRouter
from app.services.billing_client import BillingClient

router = APIRouter()
client = BillingClient()

@router.get("/contracts/{number}")
def get_contract(number: str):
    # Stub: returns demo
    return client.get_contract(number)

@router.get("/balance/{number}")
def get_balance(number: str):
    return client.get_balance(number)
