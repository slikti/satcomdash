from fastapi import APIRouter
from app.services.bank_client import BankClient

router = APIRouter()
client = BankClient()

@router.get("/accounts")
def accounts():
    return client.list_accounts()

@router.get("/payments")
def payments():
    return client.list_recent_payments()
