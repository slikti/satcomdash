from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
import os, shutil

ROOT = os.getenv("FILES_ROOT", "/data/shared")
os.makedirs(ROOT, exist_ok=True)

router = APIRouter()

class Node(BaseModel):
    name: str
    path: str
    is_dir: bool
    size: int | None = None

def _safe_join(base, *paths):
    p = os.path.realpath(os.path.join(base, *paths))
    if not p.startswith(os.path.realpath(base)):
        raise HTTPException(400, "bad path")
    return p

@router.get("/files/tree", response_model=List[Node])
def list_tree(path: str = ""):
    base = _safe_join(ROOT, path)
    if not os.path.exists(base):
        raise HTTPException(404, "not found")
    items = []
    for name in sorted(os.listdir(base)):
        fp = os.path.join(base, name)
        items.append(Node(
            name=name,
            path=os.path.relpath(fp, ROOT),
            is_dir=os.path.isdir(fp),
            size=None if os.path.isdir(fp) else os.path.getsize(fp)
        ))
    return items

@router.post("/files/mkdir")
def mkdir(path: str = Query(..., description="relative path")):
    fp = _safe_join(ROOT, path)
    os.makedirs(fp, exist_ok=True)
    return {"ok": True}

@router.post("/files/upload")
async def upload(path: str = "", file: UploadFile = File(...)):
    base = _safe_join(ROOT, path)
    os.makedirs(base, exist_ok=True)
    dest = _safe_join(base, file.filename)
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return {"ok": True, "path": os.path.relpath(dest, ROOT)}

@router.get("/files/download")
def download(path: str):
    fp = _safe_join(ROOT, path)
    if not os.path.exists(fp) or not os.path.isfile(fp):
        raise HTTPException(404, "not found")
    return FileResponse(fp, filename=os.path.basename(fp))
