from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, Integer, Numeric, Text, ForeignKey, JSON, DateTime, func

from app.db import Base

class Contact(Base):
    __tablename__ = "contacts"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String)
    email: Mapped[str | None]
    phone: Mapped[str | None]
    company: Mapped[str | None]
    created_at: Mapped[str | None]

class Deal(Base):
    __tablename__ = "deals"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String)
    amount: Mapped[float] = mapped_column(Numeric(12,2))
    stage: Mapped[str] = mapped_column(String)
    contact_id: Mapped[int | None] = mapped_column(ForeignKey("contacts.id"))
    owner: Mapped[str | None] = mapped_column(String)
    created_at: Mapped[str | None]

class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String)
    description: Mapped[str | None]
    assignee: Mapped[str | None]
    status: Mapped[str] = mapped_column(String)
    due_date: Mapped[str | None]

class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(primary_key=True)
    room: Mapped[str] = mapped_column(String)
    author: Mapped[str] = mapped_column(String)
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[str | None]

class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    event_type: Mapped[str] = mapped_column(String)
    actor: Mapped[str | None] = mapped_column(String)
    payload: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[str | None]
