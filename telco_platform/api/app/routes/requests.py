from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
import json, os

from app.db import get_db

router = APIRouter()

TARIFFS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "tariffs.json")
with open(TARIFFS_PATH, "r", encoding="utf-8") as f:
    TARIFFS = json.load(f)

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
    return TARIFFS

@router.get("/crm/masters")
def list_masters():
    from app.deps import get_env_users
    users = get_env_users()
    masters = [u.username for u in users if u.role in ("tech","master","admin")]
    return {"masters": masters}

@router.get("/crm/masters/slots")
def master_slots(master: str, db: Session = Depends(get_db)):
    q = text("SELECT slot FROM appointments WHERE master=:m ORDER BY slot")
    rows = db.execute(q, {"m": master}).fetchall()
    return {"master": master, "taken": [r[0].isoformat() for r in rows]}

@router.post("/crm/applications")
def create_application(item: ApplicationIn, db: Session = Depends(get_db)):
    if item.master and item.slot:
        q = text("SELECT 1 FROM appointments WHERE master=:m AND slot=:s")
        if db.execute(q, {"m": item.master, "s": item.slot}).first():
            raise HTTPException(409, "slot already booked")

    ins = text("""
      INSERT INTO applications(kind, service, tariff, phone, contract_no, description, address, master, slot)
      VALUES (:kind,:service,:tariff,:phone,:contract_no,:description,:address,:master,:slot)
      RETURNING id
    """)
    new_id = db.execute(ins, item.model_dump()).scalar()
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

