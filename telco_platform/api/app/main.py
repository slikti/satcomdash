from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.routes import (
    auth, crm, tasks, analytics, billing, bank, chat, calls, files, workorders, mail
)
from app.db_bootstrap import run_bootstrap

app = FastAPI(title="Telco Platform API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# роуты
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(crm.router, prefix="/crm", tags=["crm"])
app.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
app.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
app.include_router(billing.router, prefix="/billing", tags=["billing"])
app.include_router(bank.router, prefix="/bank", tags=["bank"])
app.include_router(files.router, tags=["files"])
app.include_router(chat.router, tags=["chat"])
app.include_router(calls.router, tags=["calls"])
app.include_router(workorders.router, tags=["crm-requests"])
app.include_router(mail.router, tags=["mail"])

@app.on_event("startup")
def _bootstrap():
    try:
        run_bootstrap()
        print("DB bootstrap: OK")
    except Exception as e:
        # не валим сервер, но печатаем причину
        import traceback; traceback.print_exc()

@app.get("/health")
def health():
    return {"status": "ok"}

# аккуратные JSON-ошибки
@app.exception_handler(StarletteHTTPException)
async def http_exc_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})

@app.exception_handler(Exception)
async def all_exc_handler(request: Request, exc: Exception):
    import traceback, sys
    traceback.print_exc()
    return JSONResponse(status_code=500, content={"error": "internal_error", "detail": str(exc)})
