from sqlalchemy import LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class UserAvatar(Base):
    """Stores uploaded avatar bytes so photos persist across serverless instances."""

    __tablename__ = "user_avatars"

    filename: Mapped[str] = mapped_column(String(255), primary_key=True)
    content_type: Mapped[str] = mapped_column(String(50), nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
