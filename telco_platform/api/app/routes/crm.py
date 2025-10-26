from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db import get_db
from app import models

router = APIRouter()

class ContactIn(BaseModel):
    name: str
    email: str | None = None
    phone: str | None = None
    company: str | None = None

@router.get("/contacts")
def list_contacts(db: Session = Depends(get_db)):
    rows = db.execute(models.Contact.__table__.select().order_by(models.Contact.id.desc())).fetchall()
    return [dict(r._mapping) for r in rows]

@router.post("/contacts")
def create_contact(item: ContactIn, db: Session = Depends(get_db)):
    stmt = models.Contact.__table__.insert().values(name=item.name, email=item.email, phone=item.phone, company=item.company)
    db.execute(stmt)
    db.commit()
    return {"ok": True}

class DealIn(BaseModel):
    title: str
    amount: float = 0
    stage: str = "new"
    contact_id: int | None = None
    owner: str | None = None

@router.get("/deals")
def list_deals(db: Session = Depends(get_db)):
    rows = db.execute(models.Deal.__table__.select().order_by(models.Deal.id.desc())).fetchall()
    return [dict(r._mapping) for r in rows]

@router.post("/deals")
def create_deal(item: DealIn, db: Session = Depends(get_db)):
    stmt = models.Deal.__table__.insert().values(title=item.title, amount=item.amount, stage=item.stage, contact_id=item.contact_id, owner=item.owner)
    db.execute(stmt)
    db.commit()
    return {"ok": True}
