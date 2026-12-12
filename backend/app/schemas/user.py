import re

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    avatar_url: str | None = None


class UserUpdate(BaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: str | None = Field(default=None, max_length=255)  # None = leave unchanged

    @field_validator("full_name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty")
        return v

    @field_validator("email")
    @classmethod
    def email_is_valid(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip().lower()  # emails are stored lowercase so "A@x.com" == "a@x.com"
        if not EMAIL_PATTERN.match(v):
            raise ValueError("Enter a valid email address")
        return v