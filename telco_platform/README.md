# Telco Platform (CRM + Analytics + Chat + Calls)

Единая платформа для телеком‑компании: CRM, задачи, аналитика (маркетинг/продажи),
чат (общий и личные), групповые звонки (WebRTC, mesh через WS-сигналинг),
интеграционные клиенты к биллингу (BGBilling stub) и банку (Сбер stub).

## Быстрый старт (Docker)
1) Скопируйте `.env.example` → `.env` и отредактируйте пользователей/секреты.
2) `docker compose up -d --build`
3) Откройте:
   - Frontend: http://localhost:3000
   - API (FastAPI docs): http://localhost:8000/docs
   - Nginx (gateway, прокси на FE): http://localhost

## Пользователи из `.env`
В файле `.env` задайте `USERS_JSON` — список пользователей.
Пароли можно в открытом виде либо хэшировать bcrypt'ом и проставить `password_bcrypt`.
Пример (см. `.env.example`).

## Сервисы
- **api/** — FastAPI: Auth (JWT), CRM, Tasks, Analytics, Billing/Bank stubs, Chat WS, Calls signaling (WS).
- **frontend/** — Next.js + Tailwind UI. Единый стиль, разделы: Dashboard, CRM, Analytics, Tasks, Chat, Calls.
- **gateway/** — Nginx: реверс‑прокси на фронт.
- **postgres**, **redis** — БД и кэш/шина.
- **worker/** — заготовка воркера аналитики.

## Важно
- WebRTC реализован как peer‑to‑peer (mesh) внутри комнаты. Для 3-6 людей ок, для больших — понадобится SFU.
- Клиенты BGBilling/Sber — заглушки: подключите реальные API/учётные данные в `api/app/services/*`.

## Команды
- Остановить: `docker compose down`
- Логи API: `docker compose logs -f api`
- Миграция БД (инициализация): автоматически через `init.sql` при первом запуске.

## Структура
- `api/app/routes/*` — REST/WS эндпоинты
- `api/app/services/*` — интеграции
- `api/app/models.py` — модели SQLAlchemy
- `frontend/app/*` — страницы Next.js
- `frontend/components/*` — UI
- `gateway/nginx.conf` — прокси конфиг

---
© 2025 SatCom / Стёпа
