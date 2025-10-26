import os, json, time
from datetime import datetime, timedelta
from typing import Optional, List
from pydantic import BaseModel
from jose import jwt, JWTError
from passlib.context import CryptContext

# lightweight JWT (no external pyjwt) – use jose
SECRET = os.getenv("JWT_SECRET", "devsecret_change_me")
EXPIRES_MIN = int(os.getenv("JWT_EXPIRES_MIN", "1440"))
ALGO = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class EnvUser(BaseModel):
    username: str
    role: str
    display_name: Optional[str] = None
    password: Optional[str] = None
    password_bcrypt: Optional[str] = None

def get_env_users() -> List[EnvUser]:
    raw = os.getenv("USERS_JSON", "[]")
    arr = json.loads(raw)
    return [EnvUser(**x) for x in arr]

def verify_password(plain, user: EnvUser) -> bool:
    if user.password_bcrypt:
        return pwd_context.verify(plain, user.password_bcrypt)
    if user.password is not None:
        return plain == user.password
    return False

def create_token(username: str, role: str):
    now = datetime.utcnow()
    exp = now + timedelta(minutes=EXPIRES_MIN)
    payload = {"sub": username, "role": role, "exp": exp}
    return jwt.encode(payload, SECRET, algorithm=ALGO)

def decode_token(token: str):
    try:
        return jwt.decode(token, SECRET, algorithms=[ALGO])
    except JWTError as e:
        return None
