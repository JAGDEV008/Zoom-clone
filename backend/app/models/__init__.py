# Importing every model here makes sure SQLAlchemy "knows" all tables
# before we call Base.metadata.create_all().
from app.models.avatar import UserAvatar
from app.models.meeting import Meeting
from app.models.participant import MeetingParticipant
from app.models.user import User

__all__ = ["User", "UserAvatar", "Meeting", "MeetingParticipant"]

