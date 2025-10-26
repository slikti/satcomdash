from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
import os, json

from app.db import get_db

router = APIRouter()

# --- тарифы: ленивое чтение с запасным дефолтом ---
def _tariffs_default():
    return {
        "internet": [
            {"name": "Интернет 50", "price": 450, "speed": "до 50 Мбит/с"},
            {"name": "Интернет 100", "price": 700, "speed": "до 100 Мбит/с"},
        ],
        "packages": [
            {"name": "Пакет 450", "price": 450, "desc": "50 цифровых ТВ + 192 IP"},
            {"name": "Пакет 650", "price": 650, "desc": "100 цифровых ТВ + 192 IP"},
            {"name": "Пакет 900", "price": 900, "desc": "200 цифровых ТВ + 266 IP + PREMIER"},
            {"name": "Пакет 1650", "price": 1650, "desc": "200 цифровых ТВ + 375 IP + PREMIER + Amediateka"},
        ],
    }

def _tariffs_path():
    return os.path.join(os.path.dirname(__file__), "..", "data", "tariffs.json")

def _load_tariffs():
    try:
        with open(_tariffs_path(), "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return _tariffs_default()

class ApplicationIn(BaseModel):
    kind: str = Field(pattern="^(Подключение|Ремонт)$")
    service: str = Field(pattern="^(Интернет|ТВ)$")
    tariff: Optional[str] = None
    phone: str
    contract_no: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    master: Optional[str] = None
    slot: Optional[datetime] = None

@router.get("/crm/tariffs")
def list_tariffs():
    return _load_tariffs()

@router.get("/crm/masters")
def list_masters():
    from app.deps import get_env_users
    users = get_env_users()
    masters = [u.username for u in users if u.role in ("tech", "master", "admin")]
    return {"masters": masters}

@router.get("/crm/masters/slots")
def master_slots(master: str, db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT slot FROM appointments WHERE master=:m ORDER BY slot"), {"m": master}).fetchall()
    return {"master": master, "taken": [r[0].isoformat() for r in rows]}

@router.post("/crm/applications")
def create_application(item: ApplicationIn, db: Session = Depends(get_db)):
    if item.master and item.slot:
        if db.execute(text("SELECT 1 FROM appointments WHERE master=:m AND slot=:s"),
                      {"m": item.master, "s": item.slot}).first():
            raise HTTPException(409, "slot already booked")
    new_id = db.execute(text("""
      INSERT INTO applications(kind, service, tariff, phone, contract_no, description, address, master, slot)
      VALUES (:kind,:service,:tariff,:phone,:contract_no,:description,:address,:master,:slot)
      RETURNING id
    """), item.model_dump()).scalar()
    db.commit()

    if item.master and item.slot:
        db.execute(text("""
          INSERT INTO appointments(master, slot, application_id)
          VALUES (:m, :s, :a)
        """), {"m": item.master, "s": item.slot, "a": new_id})
        db.commit()

    return {"ok": True, "id": new_id}

@router.get("/crm/applications")
def list_applications(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT * FROM applications ORDER BY id DESC")).mappings().all()
    return [dict(r) for r in rows]
