import secrets

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Meeting


def generate_meeting_code(db: Session, max_attempts: int = 10) -> str:
    """Create a random 10-digit code that is not used by any meeting yet.

    secrets (not random) gives unpredictable values, so codes can't be guessed in order.
    The UNIQUE constraint on the column is the final safety net.
    """
    for _ in range(max_attempts):
        code = str(secrets.randbelow(9_000_000_000) + 1_000_000_000)  # 1000000000..9999999999
        exists = db.scalar(select(Meeting.id).where(Meeting.meeting_code == code))
        if exists is None:
            return code
    raise RuntimeError("Could not generate a unique meeting code")
