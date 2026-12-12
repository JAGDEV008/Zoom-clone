from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.utils import utcnow
from app.models import Meeting, MeetingParticipant, User

DEFAULT_USER_EMAIL = "demo.user@zoomclone.dev"


def seed_database(db: Session) -> None:
    """Insert a default user and sample meetings. Safe to run many times."""
    if db.scalar(select(User).limit(1)) is not None:
        return  # database already has data, do nothing

    now = utcnow()
    user = User(full_name="Demo User", email=DEFAULT_USER_EMAIL)
    db.add(user)
    db.flush()  # gives user.id without committing yet

    # (code, title, description, days_from_now, hour, duration, status)
    upcoming = [
        ("4829150376", "Weekly Team Sync", "Progress updates and blockers.", 1, 10, 30),
        ("7351902846", "Project Kickoff", "Kickoff for the new client project.", 2, 15, 60),
        ("6204871935", "Design Review", "Review the dashboard mockups.", 4, 11, 45),
        ("1938475026", "Interview Prep Session", "Mock technical interview.", 7, 17, 90),
    ]
    for code, title, desc, days, hour, duration in upcoming:
        start = (now + timedelta(days=days)).replace(
            hour=hour, minute=0, second=0, microsecond=0
        )
        db.add(
            Meeting(
                meeting_code=code,
                host_id=user.id,
                title=title,
                description=desc,
                meeting_type="scheduled",
                status="scheduled",
                scheduled_start=start,
                duration_minutes=duration,
            )
        )

    # (code, title, type, days_ago, duration, guests)
    past = [
        ("5092638417", "Sprint Retrospective", "scheduled", 1, 45, ["Aman", "Riya"]),
        ("8173046259", "Quick Catch-up", "instant", 2, 20, ["Karan"]),
        ("3640195827", "Database Design Discussion", "scheduled", 4, 60, ["Neha", "Aman", "Rahul"]),
        ("9526481730", "Instant Meeting", "instant", 6, 15, []),
    ]
    for code, title, mtype, days_ago, duration, guests in past:
        started = (now - timedelta(days=days_ago)).replace(microsecond=0)
        ended = started + timedelta(minutes=duration)
        meeting = Meeting(
            meeting_code=code,
            host_id=user.id,
            title=title,
            meeting_type=mtype,
            status="ended",
            scheduled_start=started if mtype == "scheduled" else None,
            duration_minutes=duration,
            started_at=started,
            ended_at=ended,
            created_at=started - timedelta(hours=1),
        )
        meeting.participants.append(
            MeetingParticipant(
                user_id=user.id,
                display_name=user.full_name,
                role="host",
                status="left",
                joined_at=started,
                left_at=ended,
            )
        )
        for guest in guests:
            meeting.participants.append(
                MeetingParticipant(
                    display_name=guest,
                    role="participant",
                    status="left",
                    joined_at=started + timedelta(minutes=1),
                    left_at=ended,
                )
            )
        db.add(meeting)

    db.commit()