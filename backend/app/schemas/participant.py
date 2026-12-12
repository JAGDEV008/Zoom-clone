from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.meeting import MeetingOut


class ParticipantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    display_name: str
    role: str
    status: str
    is_muted: bool
    joined_at: datetime
    left_at: datetime | None


class JoinMeetingOut(BaseModel):
    meeting: MeetingOut
    participant: ParticipantOut


class LeaveMeetingRequest(BaseModel):
    participant_id: int

class HostActionRequest(BaseModel):
    participant_id: int  # the participant performing the action (must be the host)

    