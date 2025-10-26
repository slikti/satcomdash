from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app import deps
from app.deps import get_env_users

router = APIRouter()

class LoginIn(BaseModel):
    username: str
    password: str

class LoginOut(BaseModel):
    token: str
    username: str
    role: str

@router.post("/login", response_model=LoginOut)
def login(data: LoginIn):
    users = deps.get_env_users()
    user = next((u for u in users if u.username == data.username), None)
    if not user or not deps.verify_password(data.password, user):
        raise HTTPException(status_code=401, detail="invalid credentials")
    token = deps.create_token(user.username, user.role)
    return LoginOut(token=token, username=user.username, role=user.role)

@router.get("/users")
def list_users():
    users = get_env_users()
    return [{"username": u.username, "role": u.role, "display_name": u.display_name} for u in users]



