from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Base class for expected errors. Carries an HTTP status and a machine code."""

    status_code = 400
    code = "BAD_REQUEST"

    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


class MeetingNotFoundError(AppError):
    status_code = 404
    code = "MEETING_NOT_FOUND"


class MeetingNotJoinableError(AppError):
    status_code = 409
    code = "MEETING_NOT_JOINABLE"


class ForbiddenError(AppError):
    status_code = 403
    code = "FORBIDDEN"

class EmailAlreadyUsedError(AppError):
    status_code = 409
    code = "EMAIL_TAKEN"

class InvalidFileError(AppError):
    status_code = 422
    code = "INVALID_FILE"


class FileTooLargeError(AppError):
    status_code = 413
    code = "FILE_TOO_LARGE"


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message, "code": exc.code},
        )