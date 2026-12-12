from app.core.errors import register_error_handlers
from app.api.router import api_router

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

import app.models  # noqa: F401  (registers all tables)
from app.core.config import settings
from app.db.database import Base, SessionLocal, engine, get_db
from app.db.seed import seed_database

from pathlib import Path

from fastapi.staticfiles import StaticFiles

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once when the server starts
    Base.metadata.create_all(bind=engine)  # creates tables if they don't exist
    with SessionLocal() as db:
        seed_database(db)  # adds sample data only if DB is empty
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(api_router, prefix="/api/v1")

# Serves uploaded profile photos at /uploads/<filename>
Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

@app.get("/", include_in_schema=False)
def root():
    return {"message": "ZoomClone API is running. Docs at /docs"}


@app.get("/api/v1/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}