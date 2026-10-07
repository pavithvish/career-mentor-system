from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student
from app.models.student import Student

from app.schemas.settings import (
    PhoneUpdate,
    GenderUpdate,
    EmailChangeRequest,
    EmailOTPVerify,
    PasswordChangeRequest,
)

from app.services.settings_service import SettingsService


router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


# ============================================================
# GET CURRENT STUDENT SETTINGS
# ============================================================

@router.get("/me")
def get_my_settings(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    return SettingsService.get_settings(
        db,
        current_student
    )


# ============================================================
# UPDATE PHONE NUMBER
# ============================================================

@router.put("/phone")
def update_phone_number(
    data: PhoneUpdate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    try:

        updated_student = SettingsService.update_phone_number(
            db,
            current_student,
            data
        )

        return {
            "message": "Phone number updated successfully.",
            "phone_number": updated_student.phone_number
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ============================================================
# UPDATE GENDER
# ============================================================

@router.put("/gender")
def update_gender(
    data: GenderUpdate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    try:

        updated_student = SettingsService.update_gender(
            db,
            current_student,
            data
        )

        return {
            "message": "Gender updated successfully.",
            "gender": updated_student.gender
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ============================================================
# REQUEST EMAIL CHANGE
# ============================================================
#
# This endpoint:
#
# 1. Receives the new email
# 2. Checks whether the email already exists
# 3. Generates an OTP
# 4. Stores the OTP
# 5. Sends the OTP to the new email
#
# The student's email is NOT changed yet.
# ============================================================

# ============================================================
# REQUEST EMAIL CHANGE / SEND OTP
# ============================================================

@router.post("/email/request")
def request_email_change(
    data: EmailChangeRequest,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    try:

        result = SettingsService.request_email_change(
            db,
            current_student,
            data
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
# ============================================================
# VERIFY EMAIL OTP
# ============================================================
#
# This endpoint:
#
# 1. Receives the new email and OTP
# 2. Checks the OTP
# 3. Checks OTP expiration
# 4. Checks whether the OTP was already used
# 5. Changes the email only after successful verification
# ============================================================

@router.post("/email/verify")
def verify_email_change(
    data: EmailOTPVerify,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    try:

        result = SettingsService.verify_email_otp(
            db,
            current_student,
            data
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ============================================================
# CHANGE PASSWORD
# ============================================================
#
# This endpoint:
#
# 1. Checks the current password
# 2. Validates the new password
# 3. Hashes the new password
# 4. Updates the password
# 5. Sends a password-change confirmation email
#
# The new password is immediately used for the next login.
# ============================================================

@router.put("/password")
def change_password(
    data: PasswordChangeRequest,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):

    try:

        result = SettingsService.change_password(
            db,
            current_student,
            data
        )

        return {
            "message": result["message"]
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )