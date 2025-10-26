CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  role TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contacts (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deals (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  amount NUMERIC(12,2) DEFAULT 0,
  stage TEXT DEFAULT 'new',
  contact_id INT REFERENCES contacts(id),
  owner TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  assignee TEXT,
  status TEXT DEFAULT 'open',
  due_date TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  room TEXT NOT NULL,
  author TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id SERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor TEXT,
  payload JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL,              -- 'Подключение' | 'Ремонт'
  service TEXT NOT NULL,           -- 'Интернет' | 'ТВ'
  tariff TEXT,                     -- имя тарифа
  phone TEXT NOT NULL,
  contract_no TEXT,
  description TEXT,
  master TEXT,                     -- логин мастера
  slot TIMESTAMP,                  -- выбранный слот
  status TEXT DEFAULT 'new',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  master TEXT NOT NULL,
  slot TIMESTAMP NOT NULL,
  application_id INT REFERENCES applications(id)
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

CREATE UNIQUE INDEX IF NOT EXISTS email_accounts_uq ON email_accounts (provider, username);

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




-- Applications: адрес
ALTER TABLE applications ADD COLUMN IF NOT EXISTS address TEXT;

-- Tasks: статус как канбан
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'todo';
