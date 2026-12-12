from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.utils import utcnow
from app.db.database import Base


class User(Base):
    """The default logged-in user (and potential hosts). No passwords: auth is not required."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utcnow)
    avatar_path: Mapped[str | None] = mapped_column(String(255), nullable=True)

    hosted_meetings: Mapped[list["Meeting"]] = relationship(back_populates="host")
    