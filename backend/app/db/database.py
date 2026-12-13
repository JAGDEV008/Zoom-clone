import threading

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings

_db_url = settings.sqlalchemy_database_url
_is_sqlite = _db_url.startswith("sqlite")

# check_same_thread=False is SQLite-only; Postgres uses pool_pre_ping for serverless DBs.
engine = create_engine(
    _db_url,
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    pool_pre_ping=not _is_sqlite,
)


if _is_sqlite:

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(dbapi_connection, connection_record):
        # SQLite ignores foreign keys unless we turn this on for every connection.
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """All database models will inherit from this class."""


_init_lock = threading.Lock()
_db_initialized = False


def init_db() -> None:
    """Create tables and seed default data once per process (serverless-safe)."""
    global _db_initialized
    if _db_initialized:
        return
    with _init_lock:
        if _db_initialized:
            return
        import app.models  # noqa: F401  (registers all tables)
        from app.db.seed import seed_database

        Base.metadata.create_all(bind=engine)
        with SessionLocal() as db:
            seed_database(db)
        _db_initialized = True


def get_db():
    """FastAPI dependency: gives each request its own DB session, then closes it."""
    init_db()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
