import re
from datetime import datetime, timedelta

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.utils import utcnow


class InstantMeetingCreate(BaseModel):
    title: str = Field(default="Instant Meeting", min_length=1, max_length=150)


class ScheduleMeetingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=1000)
    # ISO datetime in UTC, e.g. "2026-12-20T10:30:00"
    scheduled_start: datetime
    duration_minutes: int = Field(ge=5, le=1440)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Title cannot be empty")
        return v

    @field_validator("scheduled_start")
    @classmethod
    def start_in_future(cls, v: datetime) -> datetime:
        # Normalise to naive UTC, because the DB stores naive UTC
        if v.tzinfo is not None:
            v = v.astimezone(tz=None).utctimetuple()
            v = datetime(*v[:6])
        if v < utcnow() - timedelta(minutes=1):
            raise ValueError("Scheduled time must be in the future")
        return v


class JoinMeetingRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=100)

    @field_validator("display_name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Display name cannot be empty")
        return v


class MeetingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    meeting_code: str
    title: str
    description: str | None
    meeting_type: str
    status: str
    scheduled_start: datetime | None
    duration_minutes: int
    started_at: datetime | None
    ended_at: datetime | None
    created_at: datetime
    host_name: str
    invite_path: str  # frontend path, e.g. /join/4829150376


class MeetingValidateOut(BaseModel):
    exists: bool
    joinable: bool
    status: str
    title: str


def clean_meeting_code(raw: str) -> str:
    """Accepts '482-915-0376' or '482 915 0376' and returns '4829150376'."""
    return re.sub(r"[\s-]", "", raw)

