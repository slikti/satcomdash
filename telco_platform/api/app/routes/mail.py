from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
import imaplib, email, smtplib, ssl
from email.message import EmailMessage
from email.header import decode_header, make_header

from app.db import get_db
from app.utils.crypto import encrypt, decrypt

router = APIRouter(prefix="/mail", tags=["mail"])

# ---- Модели ----
class Provider(BaseModel):
    key: str
    title: str
    imap_host: str
    imap_port: int
    smtp_host: str
    smtp_port: int
    ssl: bool = True
    note: Optional[str] = None

PROVIDERS: List[Provider] = [
    Provider(key="gmail",  title="Gmail",  imap_host="imap.gmail.com",  imap_port=993, smtp_host="smtp.gmail.com",  smtp_port=465, ssl=True,  note="Рекомендуем App Password"),
    Provider(key="yandex", title="Яндекс", imap_host="imap.yandex.ru", imap_port=993, smtp_host="smtp.yandex.ru", smtp_port=465, ssl=True,  note="Поддерживает App Password"),
    Provider(key="mailru", title="Mail.ru",imap_host="imap.mail.ru",   imap_port=993, smtp_host="smtp.mail.ru",    smtp_port=465, ssl=True,  note="Поддерживает App Password"),
    Provider(key="custom", title="Кастомный IMAP/SMTP", imap_host="", imap_port=993, smtp_host="", smtp_port=465, ssl=True, note="Укажи свои хосты"),
]

class AccountIn(BaseModel):
    provider: str = Field(description="gmail|yandex|mailru|custom")
    imap_host: Optional[str] = None
    imap_port: Optional[int] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    ssl: Optional[bool] = True
    username: str
    password: str  # app password / обычный пароль
    label: Optional[str] = None  # имя для UI

class AccountOut(BaseModel):
    id: int
    provider: str
    username: str
    label: Optional[str] = None
    created_at: str

class SendMailIn(BaseModel):
    to: str
    subject: str
    text: str

def _decode_header(v):
    try:
        return str(make_header(decode_header(v)))
    except Exception:
        return v or ""

def _connect_imap(acc, password: str):
    host = acc["imap_host"]; port = int(acc["imap_port"]); use_ssl = bool(acc["ssl"])
    if use_ssl:
        M = imaplib.IMAP4_SSL(host, port)
    else:
        M = imaplib.IMAP4(host, port)
    M.login(acc["username"], password)
    return M

def _connect_smtp(acc, password: str):
    host = acc["smtp_host"]; port = int(acc["smtp_port"]); use_ssl = bool(acc["ssl"])
    if use_ssl:
        s = smtplib.SMTP_SSL(host, port, context=ssl.create_default_context())
    else:
        s = smtplib.SMTP(host, port)
        s.starttls()
    s.login(acc["username"], password)
    return s

# ---- Провайдеры ----
@router.get("/providers")
def list_providers():
    return [p.model_dump() for p in PROVIDERS]

# ---- Аккаунты ----
@router.get("/accounts", response_model=List[AccountOut])
def accounts(db: Session = Depends(get_db)):
    rows = db.execute(text("""
      SELECT id, provider, username, label, created_at
      FROM email_accounts ORDER BY id DESC
    """)).mappings().all()
    return [AccountOut(**dict(r), created_at=r["created_at"].isoformat()).model_dump() for r in rows]

@router.post("/accounts", response_model=AccountOut)
def add_account(item: AccountIn, db: Session = Depends(get_db), test_login: bool = True):
    prov = next((p for p in PROVIDERS if p.key == item.provider), None)
    if not prov:
        raise HTTPException(400, "bad provider")

    imap_host = item.imap_host or prov.imap_host
    smtp_host = item.smtp_host or prov.smtp_host
    imap_port = item.imap_port or prov.imap_port
    smtp_port = item.smtp_port or prov.smtp_port
    ssl = item.ssl if item.ssl is not None else prov.ssl

    # опциональная проверка логина: можно отключить ?test_login=false
    if test_login:
        try:
            M = imaplib.IMAP4_SSL(imap_host, imap_port) if ssl else imaplib.IMAP4(imap_host, imap_port)
            M.login(item.username, item.password)
            M.logout()
        except Exception as e:
            raise HTTPException(400, f"IMAP login failed: {e}")

    enc = encrypt(item.password)
    r = db.execute(text("""
      INSERT INTO email_accounts(provider, imap_host, imap_port, smtp_host, smtp_port, ssl, username, secret_encrypted, label)
      VALUES (:provider,:imap_host,:imap_port,:smtp_host,:smtp_port,:ssl,:username,:secret_encrypted,:label)
      ON CONFLICT (provider, username) DO UPDATE
        SET imap_host=EXCLUDED.imap_host, imap_port=EXCLUDED.imap_port,
            smtp_host=EXCLUDED.smtp_host, smtp_port=EXCLUDED.smtp_port,
            ssl=EXCLUDED.ssl, secret_encrypted=EXCLUDED.secret_encrypted, label=EXCLUDED.label
      RETURNING id, created_at
    """), {
        "provider": item.provider, "imap_host": imap_host, "imap_port": imap_port,
        "smtp_host": smtp_host, "smtp_port": smtp_port, "ssl": ssl,
        "username": item.username, "secret_encrypted": enc, "label": item.label or item.username
    }).mappings().first()
    db.commit()
    return AccountOut(id=r["id"], provider=item.provider, username=item.username,
                      label=item.label or item.username, created_at=r["created_at"].isoformat())


@router.delete("/accounts/{acc_id}")
def del_account(acc_id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM email_cache WHERE account_id=:id"), {"id": acc_id})
    db.execute(text("DELETE FROM email_accounts WHERE id=:id"), {"id": acc_id})
    db.commit()
    return {"ok": True}

def _load_account(db: Session, acc_id: int):
    acc = db.execute(text("SELECT * FROM email_accounts WHERE id=:id"), {"id":acc_id}).mappings().first()
    if not acc: raise HTTPException(404, "account not found")
    pwd = decrypt(acc["secret_encrypted"])
    return acc, pwd

# ---- Синк и чтение ----
@router.post("/accounts/{acc_id}/sync")
def sync_inbox(acc_id: int, limit: int = 50, db: Session = Depends(get_db)):
    acc, pwd = _load_account(db, acc_id)
    try:
        M = _connect_imap(acc, pwd)
        M.select("INBOX")
        typ, data = M.uid("search", None, "ALL")
        if typ != "OK": raise RuntimeError("search failed")
        uids = [int(x) for x in (data[0] or b"").split()]
        uids = uids[-limit:]
        for uid in uids:
            typ, msgdata = M.uid("fetch", str(uid), "(RFC822 FLAGS)")
            if typ != "OK" or not msgdata or not msgdata[0]:
                continue
            raw = msgdata[0][1]
            msg = email.message_from_bytes(raw)
            subj = _decode_header(msg.get("Subject", ""))
            from_ = _decode_header(msg.get("From", ""))
            to_   = _decode_header(msg.get("To", ""))
            date_ = msg.get("Date")
            try:
                snippet = ""
                if msg.is_multipart():
                    for part in msg.walk():
                        ct = part.get_content_type()
                        if ct == "text/plain":
                            payload = part.get_payload(decode=True) or b""
                            snippet = (payload.decode(errors="ignore")).strip().replace("\r"," ").replace("\n"," ")[:300]
                            break
                else:
                    payload = msg.get_payload(decode=True) or b""
                    snippet = (payload.decode(errors="ignore")).strip().replace("\r"," ").replace("\n"," ")[:300]
            except Exception:
                snippet = ""
            flags = ""
            for d in msgdata:
                if isinstance(d, tuple) and isinstance(d[0], bytes):
                    meta = d[0].decode("utf-8","ignore")
                    if "FLAGS" in meta: flags = meta

            db.execute(text("""
              INSERT INTO email_cache(account_id, uid, subject, from_addr, to_addr, date, snippet, flags, raw)
              VALUES (:a,:u,:s,:f,:t,:d,:sn,:fl,:raw)
              ON CONFLICT(account_id, uid) DO UPDATE
                SET subject=EXCLUDED.subject, from_addr=EXCLUDED.from_addr, to_addr=EXCLUDED.to_addr,
                    date=EXCLUDED.date, snippet=EXCLUDED.snippet, flags=EXCLUDED.flags, raw=EXCLUDED.raw
            """), {
                "a": acc_id, "u": uid, "s": subj, "f": from_, "t": to_, "d": date_,
                "sn": snippet, "fl": flags, "raw": raw
            })
        db.commit()
        M.logout()
        return {"ok": True, "count": len(uids)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, f"sync error: {e}")

@router.get("/accounts/{acc_id}/messages")
def list_messages(acc_id: int, limit: int = 50, db: Session = Depends(get_db)):
    rows = db.execute(text("""
      SELECT uid, subject, from_addr, to_addr, date, snippet
      FROM email_cache WHERE account_id=:a ORDER BY uid DESC LIMIT :l
    """), {"a": acc_id, "l": limit}).mappings().all()
    return [dict(r) for r in rows]

@router.get("/accounts/{acc_id}/messages/{uid}")
def get_message(acc_id: int, uid: int, db: Session = Depends(get_db)):
    row = db.execute(text("""
      SELECT uid, subject, from_addr, to_addr, date, raw
      FROM email_cache WHERE account_id=:a AND uid=:u
    """), {"a": acc_id, "u": uid}).mappings().first()
    if not row: raise HTTPException(404, "not found")
    # отдаём как простой JSON (без вложений)
    msg = email.message_from_bytes(row["raw"])
    body_text = ""
    if msg.is_multipart():
        for part in msg.walk():
            if part.get_content_type() == "text/plain":
                body_text = (part.get_payload(decode=True) or b"").decode(errors="ignore")
                break
    else:
        body_text = (msg.get_payload(decode=True) or b"").decode(errors="ignore")
    return {
        "uid": row["uid"],
        "subject": _decode_header(msg.get("Subject","")),
        "from": _decode_header(msg.get("From","")),
        "to": _decode_header(msg.get("To","")),
        "date": msg.get("Date"),
        "body": body_text,
    }

# ---- Отправка ----
@router.post("/accounts/{acc_id}/send")
def send_mail(acc_id: int, item: SendMailIn, db: Session = Depends(get_db)):
    acc, pwd = _load_account(db, acc_id)
    try:
        m = EmailMessage()
        m["From"] = acc["username"]
        m["To"] = item.to
        m["Subject"] = item.subject
        m.set_content(item.text)
        s = _connect_smtp(acc, pwd)
        s.send_message(m)
        s.quit()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(400, f"smtp error: {e}")
