from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.meeting import (
    InstantMeetingCreate,
    JoinMeetingRequest,
    MeetingOut,
    MeetingValidateOut,
    ScheduleMeetingCreate,
)

from app.schemas.participant import (
    HostActionRequest,
    JoinMeetingOut,
    LeaveMeetingRequest,
    ParticipantOut,
)

from app.services import meeting_service as service

router = APIRouter(prefix="/meetings", tags=["Meetings"])


@router.post("/instant", response_model=JoinMeetingOut, status_code=status.HTTP_201_CREATED)
def create_instant_meeting(
    data: InstantMeetingCreate | None = None, db: Session = Depends(get_db)
):
    """Creates a live meeting. The host is added as the first participant."""
    meeting = service.create_instant_meeting(db, data or InstantMeetingCreate())
    host_participant = meeting.participants[0]
    return JoinMeetingOut(
        meeting=service.to_meeting_out(meeting),
        participant=ParticipantOut.model_validate(host_participant),
    )


@router.post("/schedule", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
def schedule_meeting(data: ScheduleMeetingCreate, db: Session = Depends(get_db)):
    meeting = service.schedule_meeting(db, data)
    return service.to_meeting_out(meeting)


@router.get("/upcoming", response_model=list[MeetingOut])
def get_upcoming_meetings(db: Session = Depends(get_db)):
    return [service.to_meeting_out(m) for m in service.list_upcoming(db)]


@router.get("/recent", response_model=list[MeetingOut])
def get_recent_meetings(db: Session = Depends(get_db)):
    return [service.to_meeting_out(m) for m in service.list_recent(db)]


@router.get("/{code}/validate", response_model=MeetingValidateOut)
def validate_meeting(code: str, db: Session = Depends(get_db)):
    """404 if the Meeting ID does not exist, otherwise says whether it can be joined."""
    meeting = service.get_meeting_or_404(db, code)
    return MeetingValidateOut(
        exists=True,
        joinable=meeting.status not in ("ended", "cancelled"),
        status=meeting.status,
        title=meeting.title,
    )


@router.get("/{code}", response_model=MeetingOut)
def get_meeting(code: str, db: Session = Depends(get_db)):
    return service.to_meeting_out(service.get_meeting_or_404(db, code))

@router.post("/{code}/start", response_model=JoinMeetingOut)
def start_meeting(code: str, db: Session = Depends(get_db)):
    meeting, participant = service.start_meeting(db, code)
    return JoinMeetingOut(
        meeting=service.to_meeting_out(meeting),
        participant=ParticipantOut.model_validate(participant),
    )

@router.post("/{code}/join", response_model=JoinMeetingOut)
def join_meeting(code: str, data: JoinMeetingRequest, db: Session = Depends(get_db)):
    meeting, participant = service.join_meeting(db, code, data.display_name)
    return JoinMeetingOut(
        meeting=service.to_meeting_out(meeting),
        participant=ParticipantOut.model_validate(participant),
    )


@router.post("/{code}/leave", response_model=ParticipantOut)
def leave_meeting(code: str, data: LeaveMeetingRequest, db: Session = Depends(get_db)):
    return service.leave_meeting(db, code, data.participant_id)


@router.post("/{code}/end", response_model=MeetingOut)
def end_meeting(code: str, data: HostActionRequest, db: Session = Depends(get_db)):
    return service.to_meeting_out(service.end_meeting(db, code, data.participant_id))


@router.get("/{code}/participants", response_model=list[ParticipantOut])
def list_participants(code: str, db: Session = Depends(get_db)):
    meeting = service.get_meeting_or_404(db, code)
    return [p for p in meeting.participants if p.status == "joined"]

@router.post("/{code}/mute-all", response_model=list[ParticipantOut])
def mute_all_participants(code: str, data: HostActionRequest, db: Session = Depends(get_db)):
    return service.mute_all(db, code, data.participant_id)


@router.delete("/{code}/participants/{target_id}", response_model=ParticipantOut)
def remove_participant(
    code: str, target_id: int, by: int, db: Session = Depends(get_db)
):
    """`by` = participant id of the host who performs the removal."""
    return service.remove_participant(db, code, target_id, by)