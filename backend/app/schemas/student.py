
from datetime import datetime

from pydantic import BaseModel, EmailStr, ConfigDict


# ============================================================
# BASE SCHEMA
# ============================================================

class StudentBase(BaseModel):

    full_name: str

    matric_no: str

    email: EmailStr

    programme: str

    year_of_study: int

    status: str


# ============================================================
# CREATE SCHEMA
# ============================================================

class StudentCreate(StudentBase):

    password: str

    phone_number: str | None = None

    gender: str | None = None

    faculty: str | None = None


# ============================================================
# UPDATE SCHEMA
# ============================================================

class StudentUpdate(BaseModel):

    phone_number: str | None = None

    gender: str | None = None


# ============================================================
# RESPONSE SCHEMA
# ============================================================

class StudentResponse(StudentBase):

    student_id: int

    phone_number: str | None = None

    gender: str | None = None

    faculty: str | None = None

    profile_image: str | None = None

    last_login_at: datetime | None = None

    model_config = ConfigDict(
        from_attributes=True
    )
