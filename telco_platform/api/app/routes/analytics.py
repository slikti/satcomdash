from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.db import get_db

router = APIRouter()

class EventIn(BaseModel):
    event_type: str
    actor: str | None = None
    payload: dict | None = None

@router.post("/event")
def add_event(e: EventIn, db: Session = Depends(get_db)):
    db.execute(text("INSERT INTO analytics_events(event_type, actor, payload) VALUES (:t, :a, :p)"),
               {"t": e.event_type, "a": e.actor, "p": e.payload})
    db.commit()
    return {"ok": True}

@router.get("/kpi")
def kpi(db: Session = Depends(get_db)):
    q = text("""
      SELECT event_type, COUNT(*) AS cnt
      FROM analytics_events
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY event_type ORDER BY cnt DESC
    """)
    rows = db.execute(q).fetchall()
    return [dict(r._mapping) for r in rows]
