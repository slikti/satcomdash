from sqlalchemy import text
from app.db import engine

DDL = """
CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  kind TEXT,
  service TEXT,
  tariff TEXT,
  phone TEXT,
  contract_no TEXT,
  description TEXT,
  address TEXT,
  master TEXT,
  slot TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  master TEXT NOT NULL,
  slot TIMESTAMP NOT NULL,
  application_id INT NULL REFERENCES applications(id) ON DELETE SET NULL,
  UNIQUE(master, slot)
);

CREATE TABLE IF NOT EXISTS email_accounts (
  id SERIAL PRIMARY KEY,
  provider TEXT NOT NULL,
  imap_host TEXT NOT NULL,
  imap_port INT NOT NULL,
  smtp_host TEXT NOT NULL,
  smtp_port INT NOT NULL,
  ssl BOOLEAN DEFAULT TRUE,
  username TEXT NOT NULL,
  secret_encrypted TEXT NOT NULL,
  label TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS email_accounts_uq ON email_accounts(provider, username);

CREATE TABLE IF NOT EXISTS email_cache (
  id SERIAL PRIMARY KEY,
  account_id INT NOT NULL REFERENCES email_accounts(id) ON DELETE CASCADE,
  uid BIGINT NOT NULL,
  subject TEXT,
  from_addr TEXT,
  to_addr TEXT,
  date TEXT,
  snippet TEXT,
  flags TEXT,
  raw BYTEA,
  UNIQUE(account_id, uid)
);
"""

def run_bootstrap():
    with engine.begin() as conn:
        conn.execute(text(DDL))
