import base64, os, hashlib
from cryptography.fernet import Fernet

def _derive_key(secret: str) -> bytes:
    # из JWT_SECRET делаем 32 байта для Fernet
    h = hashlib.sha256(secret.encode("utf-8")).digest()
    return base64.urlsafe_b64encode(h)

def get_fernet() -> Fernet:
    secret = os.getenv("JWT_SECRET", "change_me_supersecret")
    return Fernet(_derive_key(secret))

def encrypt(plain: str) -> str:
    return get_fernet().encrypt(plain.encode("utf-8")).decode("utf-8")

def decrypt(token: str) -> str:
    return get_fernet().decrypt(token.encode("utf-8")).decode("utf-8")
