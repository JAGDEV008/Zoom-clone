from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

import app.models  # noqa: F401  (registers all tables)
from app.api.router import api_router
from app.core.config import settings
from app.core.errors import register_error_handlers
from app.db.database import get_db, init_db
from app.services import meeting_service as service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once when the server starts
    init_db()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.frontend_origin_regex,
    allow_credentials="*" not in settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(api_router, prefix="/api/v1")


@app.get("/uploads/{filename}", include_in_schema=False)
def read_uploaded_avatar(filename: str, db: Session = Depends(get_db)):
    asset = service.get_avatar_asset(db, filename)
    if asset is None:
        raise HTTPException(status_code=404, detail="File not found")
    data, content_type = asset
    return Response(
        content=data,
        media_type=content_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/", include_in_schema=False)
def root():
    return {"message": "ZoomClone API is running. Docs at /docs"}


@app.get("/api/v1/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
