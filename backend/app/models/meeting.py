from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.utils import utcnow
from app.db.database import Base


class Meeting(Base):
    __tablename__ = "meetings"
    __table_args__ = (
        CheckConstraint("meeting_type IN ('instant', 'scheduled')", name="ck_meetings_type"),
        CheckConstraint(
            "status IN ('scheduled', 'live', 'ended', 'cancelled')", name="ck_meetings_status"
        ),
        CheckConstraint("duration_minutes BETWEEN 5 AND 1440", name="ck_meetings_duration"),
        # Speeds up "upcoming meetings of this host" queries
        Index("ix_meetings_host_status_start", "host_id", "status", "scheduled_start"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # 10 digit public ID. unique=True also creates an index for fast lookup.
    meeting_code: Mapped[str] = mapped_column(String(10), nullable=False, unique=True)
    host_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    meeting_type: Mapped[str] = mapped_column(String(10), nullable=False)
    status: Mapped[str] = mapped_column(String(10), nullable=False, default="scheduled")
    scheduled_start: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    duration_minutes: Mapped[int] = mapped_column(nullable=False, default=40)
    started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utcnow)

    host: Mapped["User"] = relationship(back_populates="hosted_meetings")
    participants: Mapped[list["MeetingParticipant"]] = relationship(
        back_populates="meeting", cascade="all, delete-orphan"
    )