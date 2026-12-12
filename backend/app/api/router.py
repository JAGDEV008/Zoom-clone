from fastapi import APIRouter

from app.api.routes import meetings, users

api_router = APIRouter()
api_router.include_router(meetings.router)
api_router.include_router(users.router)