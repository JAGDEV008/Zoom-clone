from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.services import meeting_service as service
from app.schemas.user import UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserOut)
def read_current_user(db: Session = Depends(get_db)):
    """Returns the default logged-in user."""
    return service.to_user_out(service.get_current_user(db))


@router.patch("/me", response_model=UserOut)
def update_current_user(data: UserUpdate, db: Session = Depends(get_db)):
    """Updates the profile: display name and (optionally) email."""
    return service.to_user_out(
        service.update_current_user(db, data.full_name, data.email)
    )


@router.post("/me/avatar", response_model=UserOut)
def upload_avatar(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Uploads a profile photo (JPG, PNG or WebP, max 2 MB)."""
    # Read one byte more than the limit so we can detect oversized files
    data = file.file.read(service.MAX_AVATAR_BYTES + 1)
    return service.to_user_out(service.save_avatar(db, data))


@router.delete("/me/avatar", response_model=UserOut)
def delete_avatar(db: Session = Depends(get_db)):
    return service.to_user_out(service.remove_avatar(db))