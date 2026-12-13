from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

# from app.core.errors import ForbiddenError, MeetingNotFoundError, MeetingNotJoinableError

from app.core.errors import (
    EmailAlreadyUsedError,
    FileTooLargeError,
    ForbiddenError,
    InvalidFileError,
    MeetingNotFoundError,
    MeetingNotJoinableError,
)

from app.core.utils import utcnow
from app.models import Meeting, MeetingParticipant, User, UserAvatar
from app.schemas.meeting import (
    InstantMeetingCreate,
    MeetingOut,
    ScheduleMeetingCreate,
    clean_meeting_code,
)
from app.services.id_generator import generate_meeting_code

import uuid
from pathlib import Path

from app.core.config import settings
from app.schemas.user import UserOut

# ---------- helpers ----------

def get_current_user(db: Session) -> User:
    """The assignment says a default user is already logged in.

    We pick the first user by id. We do NOT look it up by email, because the
    email can be edited in Settings.
    """
    user = db.scalar(select(User).order_by(User.id).limit(1))
    if user is None:
        raise RuntimeError("Default user missing. Was the database seeded?")
    return user

def update_current_user(db: Session, full_name: str, email: str | None = None) -> User:
    user = get_current_user(db)
    user.full_name = full_name

    if email is not None and email != user.email:
        # Friendly check first; the UNIQUE constraint below is the final safety net
        taken = db.scalar(select(User.id).where(User.email == email, User.id != user.id))
        if taken is not None:
            raise EmailAlreadyUsedError("This email is already in use.")
        user.email = email

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailAlreadyUsedError("This email is already in use.")
    db.refresh(user)
    return user

# ---------- profile photo ----------

MAX_AVATAR_BYTES = 2 * 1024 * 1024  # 2 MB


def to_user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        avatar_url=f"/uploads/{user.avatar_path}" if user.avatar_path else None,
    )


_IMAGE_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def _detect_image_extension(data: bytes) -> str | None:
    """Looks at the first bytes of the file, not at what the client claims."""
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def _delete_avatar_file(filename: str | None) -> None:
    if filename:
        (Path(settings.upload_dir) / filename).unlink(missing_ok=True)


def _delete_avatar_record(db: Session, filename: str | None) -> None:
    if not filename:
        return
    record = db.get(UserAvatar, filename)
    if record is not None:
        db.delete(record)


def save_avatar(db: Session, data: bytes) -> User:
    if not data:
        raise InvalidFileError("The file is empty.")
    if len(data) > MAX_AVATAR_BYTES:
        raise FileTooLargeError("Image must be 2 MB or smaller.")
    extension = _detect_image_extension(data)
    if extension is None:
        raise InvalidFileError("Only JPG, PNG or WebP images are allowed.")

    user = get_current_user(db)
    folder = Path(settings.upload_dir)
    folder.mkdir(parents=True, exist_ok=True)

    # We choose the filename ourselves; the client's filename is never used
    filename = f"user{user.id}-{uuid.uuid4().hex}{extension}"
    (folder / filename).write_bytes(data)

    old_file = user.avatar_path
    user.avatar_path = filename
    db.add(
        UserAvatar(
            filename=filename,
            content_type=_IMAGE_MIME_TYPES[extension],
            data=data,
        )
    )
    _delete_avatar_record(db, old_file)
    db.commit()
    db.refresh(user)
    _delete_avatar_file(old_file)  # remove the previous photo, only after DB succeeded
    return user


def remove_avatar(db: Session) -> User:
    user = get_current_user(db)
    old_file = user.avatar_path
    user.avatar_path = None
    _delete_avatar_record(db, old_file)
    db.commit()
    db.refresh(user)
    _delete_avatar_file(old_file)
    return user


def get_avatar_asset(db: Session, filename: str) -> tuple[bytes, str] | None:
    """Resolve an uploaded avatar from local disk or the database."""
    safe_name = Path(filename).name
    if safe_name != filename:
        return None
    disk_path = Path(settings.upload_dir) / safe_name
    if disk_path.is_file():
        ext = disk_path.suffix.lower()
        return disk_path.read_bytes(), _IMAGE_MIME_TYPES.get(ext, "application/octet-stream")
    record = db.get(UserAvatar, safe_name)
    if record is not None:
        return record.data, record.content_type
    return None

def to_meeting_out(meeting: Meeting) -> MeetingOut:
    return MeetingOut(
        meeting_code=meeting.meeting_code,
        title=meeting.title,
        description=meeting.description,
        meeting_type=meeting.meeting_type,
        status=meeting.status,
        scheduled_start=meeting.scheduled_start,
        duration_minutes=meeting.duration_minutes,
        started_at=meeting.started_at,
        ended_at=meeting.ended_at,
        created_at=meeting.created_at,
        host_name=meeting.host.full_name,
        invite_path=f"/join/{meeting.meeting_code}",
    )


def get_meeting_or_404(db: Session, raw_code: str) -> Meeting:
    code = clean_meeting_code(raw_code)
    meeting = db.scalar(
        select(Meeting)
        .options(selectinload(Meeting.host), selectinload(Meeting.participants))
        .where(Meeting.meeting_code == code)
    )
    if meeting is None:
        raise MeetingNotFoundError("No meeting found with this Meeting ID.")
    return meeting


def _save_new_meeting(db: Session, meeting: Meeting) -> Meeting:
    """Insert a meeting, retrying with a new code if a (very rare) collision happens."""
    for _ in range(3):
        try:
            db.add(meeting)
            db.commit()
            db.refresh(meeting)
            return meeting
        except IntegrityError:
            db.rollback()
            meeting.meeting_code = generate_meeting_code(db)
    raise RuntimeError("Could not save meeting")


# ---------- create ----------

def create_instant_meeting(db: Session, data: InstantMeetingCreate) -> Meeting:
    user = get_current_user(db)
    now = utcnow()
    meeting = Meeting(
        meeting_code=generate_meeting_code(db),
        host_id=user.id,
        title=data.title,
        meeting_type="instant",
        status="live",
        duration_minutes=40,
        started_at=now,
    )
    meeting.participants.append(
        MeetingParticipant(
            user_id=user.id, display_name=user.full_name, role="host", joined_at=now
        )
    )
    return _save_new_meeting(db, meeting)


def schedule_meeting(db: Session, data: ScheduleMeetingCreate) -> Meeting:
    user = get_current_user(db)
    meeting = Meeting(
        meeting_code=generate_meeting_code(db),
        host_id=user.id,
        title=data.title,
        description=data.description,
        meeting_type="scheduled",
        status="scheduled",
        scheduled_start=data.scheduled_start,
        duration_minutes=data.duration_minutes,
    )
    return _save_new_meeting(db, meeting)


# ---------- read ----------

def list_upcoming(db: Session) -> list[Meeting]:
    user = get_current_user(db)
    # Include meetings that started up to their duration ago, so a meeting that is
    # running right now does not vanish from the list.
    return list(
        db.scalars(
            select(Meeting)
            .options(selectinload(Meeting.host))
            .where(
                Meeting.host_id == user.id,
                Meeting.status == "scheduled",
                Meeting.scheduled_start >= utcnow() - timedelta(hours=1),
            )
            .order_by(Meeting.scheduled_start.asc())
        )
    )


def list_recent(db: Session, limit: int = 10) -> list[Meeting]:
    user = get_current_user(db)
    return list(
        db.scalars(
            select(Meeting)
            .options(selectinload(Meeting.host))
            .where(Meeting.host_id == user.id, Meeting.status.in_(["ended", "live"]))
            .order_by(Meeting.created_at.desc())
            .limit(limit)
        )
    )


# ---------- join / leave / end ----------

def _ensure_joinable(meeting: Meeting) -> None:
    if meeting.status in ("ended", "cancelled"):
        raise MeetingNotJoinableError(f"This meeting has {meeting.status}.")

def start_meeting(db: Session, raw_code: str):
    """Host starts (or re-enters) their own meeting and gets the host role."""
    meeting = get_meeting_or_404(db, raw_code)
    _ensure_joinable(meeting)
    user = get_current_user(db)
    if meeting.host_id != user.id:
        raise ForbiddenError("Only the host can start this meeting.")

    if meeting.status == "scheduled":
        meeting.status = "live"
        meeting.started_at = utcnow()

    # Reuse the host's active participant row if they are already inside
    participant = next(
        (p for p in meeting.participants if p.role == "host" and p.status == "joined"),
        None,
    )
    if participant is None:
        participant = MeetingParticipant(
            meeting_id=meeting.id,
            user_id=user.id,
            display_name=user.full_name,
            role="host",
        )
        db.add(participant)

    db.commit()
    db.refresh(participant)
    db.refresh(meeting)
    return meeting, participant

def join_meeting(db: Session, raw_code: str, display_name: str):
    meeting = get_meeting_or_404(db, raw_code)
    _ensure_joinable(meeting)

    # A scheduled meeting becomes live when the first person joins
    if meeting.status == "scheduled":
        meeting.status = "live"
        meeting.started_at = utcnow()

    participant = MeetingParticipant(
        meeting_id=meeting.id, display_name=display_name, role="participant"
    )
    db.add(participant)
    db.commit()
    db.refresh(participant)
    db.refresh(meeting)
    return meeting, participant


def leave_meeting(db: Session, raw_code: str, participant_id: int) -> MeetingParticipant:
    meeting = get_meeting_or_404(db, raw_code)
    participant = db.scalar(
        select(MeetingParticipant).where(
            MeetingParticipant.id == participant_id,
            MeetingParticipant.meeting_id == meeting.id,
        )
    )
    if participant is None:
        raise MeetingNotFoundError("Participant not found in this meeting.")
    if participant.status == "joined":
        participant.status = "left"
        participant.left_at = utcnow()
        db.commit()
        db.refresh(participant)
    return participant


def end_meeting(db: Session, raw_code: str, acting_participant_id: int) -> Meeting:
    meeting = get_meeting_or_404(db, raw_code)
    _ensure_joinable(meeting)
    _require_host(meeting, acting_participant_id)

    now = utcnow()
    meeting.status = "ended"
    meeting.ended_at = now
    for p in meeting.participants:
        if p.status == "joined":
            p.status = "left"
            p.left_at = now
    db.commit()
    db.refresh(meeting)
    return meeting

# ---------- host controls ----------

def _require_host(meeting: Meeting, acting_participant_id: int) -> None:
    """The caller must be a participant currently in this meeting with the host role."""
    actor = next(
        (
            p
            for p in meeting.participants
            if p.id == acting_participant_id and p.status == "joined"
        ),
        None,
    )
    if actor is None or actor.role != "host":
        raise ForbiddenError("Only the host can do this.")


def mute_all(db: Session, raw_code: str, acting_participant_id: int) -> list[MeetingParticipant]:
    meeting = get_meeting_or_404(db, raw_code)
    _ensure_joinable(meeting)
    _require_host(meeting, acting_participant_id)

    for p in meeting.participants:
        if p.status == "joined" and p.role != "host":
            p.is_muted = True
    db.commit()
    db.refresh(meeting)
    return [p for p in meeting.participants if p.status == "joined"]


def remove_participant(
    db: Session, raw_code: str, target_id: int, acting_participant_id: int
) -> MeetingParticipant:
    meeting = get_meeting_or_404(db, raw_code)
    _ensure_joinable(meeting)
    _require_host(meeting, acting_participant_id)

    target = next((p for p in meeting.participants if p.id == target_id), None)
    if target is None:
        raise MeetingNotFoundError("Participant not found in this meeting.")
    if target.role == "host":
        raise ForbiddenError("The host cannot be removed.")

    if target.status == "joined":
        target.status = "removed"
        target.left_at = utcnow()
        db.commit()
        db.refresh(target)
    return target