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
# IMPORTANT:
# This schema will NOT be used by Profile.
#
# Later, Settings will have separate schemas for:
# - Phone number
# - Gender
# - Email + OTP
# - Password
#
# This prevents students from changing:
# - Student ID
# - Matric number
# - Programme
# - Faculty
# - Status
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

    model_config = ConfigDict(
        from_attributes=True
    )