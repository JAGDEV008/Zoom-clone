from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.utils import utcnow
from app.db.database import Base


class MeetingParticipant(Base):
    """One row = one person's attendance in one meeting."""

    __tablename__ = "meeting_participants"
    __table_args__ = (
        CheckConstraint("role IN ('host', 'participant')", name="ck_participants_role"),
        CheckConstraint(
            "status IN ('joined', 'left', 'removed')", name="ck_participants_status"
        ),
        Index("ix_participants_meeting_status", "meeting_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False
    )
    # NULL for guests who just typed a display name
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    role: Mapped[str] = mapped_column(String(12), nullable=False, default="participant")
    status: Mapped[str] = mapped_column(String(10), nullable=False, default="joined")
    is_muted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utcnow)
    left_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    meeting: Mapped["Meeting"] = relationship(back_populates="participants")