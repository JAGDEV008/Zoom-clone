import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Reads configuration from environment variables / .env file."""

    app_name: str = "ZoomClone API"
    database_url: str = (
        "sqlite:////tmp/zoomclone.db"
        if os.environ.get("VERCEL")
        else "sqlite:///./zoomclone.db"
    )
    frontend_origins: str = "http://localhost:3000"
    frontend_origin_regex: str | None = None
    upload_dir: str = "/tmp/uploads" if os.environ.get("VERCEL") else "./uploads"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def sqlalchemy_database_url(self) -> str:
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return "postgresql://" + url[len("postgres://") :]
        return url

    @property
    def cors_origins(self) -> list[str]:
        return [
            o.strip().rstrip("/")
            for o in self.frontend_origins.split(",")
            if o.strip()
        ]


settings = Settings()
