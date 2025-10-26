from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.db import get_db

router = APIRouter()

class TaskIn(BaseModel):
    title: str
    description: str | None = None
    assignee: str | None = None
    status: str = "todo"  # todo | doing | done
    due_date: str | None = None

@router.get("")
def list_tasks(db: Session = Depends(get_db)):
    q = text("SELECT id, title, description, assignee, status, due_date FROM tasks ORDER BY id DESC")
    rows = db.execute(q).mappings().all()
    return [dict(r) for r in rows]

@router.post("")
def create_task(item: TaskIn, db: Session = Depends(get_db)):
    q = text("""
      INSERT INTO tasks(title, description, assignee, status, due_date)
      VALUES (:title, :description, :assignee, :status, :due_date)
    """)
    db.execute(q, item.model_dump())
    db.commit()
    return {"ok": True}

@router.put("/{task_id}")
def update_task(task_id: int, item: TaskIn, db: Session = Depends(get_db)):
    q = text("""
      UPDATE tasks SET title=:title, description=:description, assignee=:assignee, status=:status, due_date=:due_date
      WHERE id=:id
    """)
    db.execute(q, {**item.model_dump(), "id": task_id})
    db.commit()
    return {"ok": True}

@router.patch("/{task_id}/status")
def set_status(task_id: int, status: str, db: Session = Depends(get_db)):
    if status not in ("todo","doing","done"):
      raise HTTPException(400, "bad status")
    db.execute(text("UPDATE tasks SET status=:s WHERE id=:id"), {"s": status, "id": task_id})
    db.commit()
    return {"ok": True}
