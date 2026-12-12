from datetime import datetime, timezone


def utcnow() -> datetime:
    """Current time in UTC, without tzinfo.

    SQLite does not store timezones, so we follow one rule everywhere:
    the database always holds UTC. The frontend converts to local time.
    """
    return datetime.now(timezone.utc).replace(tzinfo=None)