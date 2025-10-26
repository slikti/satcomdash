import os

class BankClient:
    def __init__(self):
        self.base = os.getenv("SBER_BASE_URL", "https://api.sberbank.ru/stub")
        self.token = os.getenv("SBER_TOKEN", "stub")

    def list_accounts(self):
        # TODO: call bank API
        return [{"id": "acc-1", "name": "Operating", "balance": 1000000.00, "currency": "RUB"}]

    def list_recent_payments(self):
        # TODO: call bank API
        return [
            {"id": "pmt-1", "amount": 1500.00, "purpose": "Internet service", "counterparty": "Иванов И.И."},
            {"id": "pmt-2", "amount": 990.00, "purpose": "КТВ", "counterparty": "ООО Ромашка"},
        ]
