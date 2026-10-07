from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm

from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.schemas.student import (
    StudentCreate,
    StudentResponse
)

from app.schemas.auth import (
    Token,
    ForgotPasswordRequest,
    ResetPasswordRequest
)

from app.services.auth_service import AuthService


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# ============================================================
# REGISTER
# ============================================================

@router.post(
    "/register",
    response_model=StudentResponse
)
def register_student(
    student: StudentCreate,
    db: Session = Depends(get_db)
):

    new_student = AuthService.register_student(
        db,
        student
    )

    if new_student is None:

        raise HTTPException(
            status_code=400,
            detail="Email already exists."
        )

    return new_student


# ============================================================
# LOGIN
# ============================================================

@router.post(
    "/login",
    response_model=Token
)
def login_student(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    token = AuthService.login_student(
        db,
        form_data.username,
        form_data.password
    )

    if token is None:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    return token


# ============================================================
# FORGOT PASSWORD
# ============================================================

@router.post(
    "/forgot-password"
)
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):

    email_sent = AuthService.forgot_password(
        db,
        request.email
    )

    if not email_sent:

        raise HTTPException(
            status_code=404,
            detail="Email address not found or unable to send reset email."
        )

    return {
        "message": (
            "A password reset link has been sent "
            "to your email address."
        )
    }


# ============================================================
# RESET PASSWORD
# ============================================================

@router.post(
    "/reset-password"
)
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):

    success, message = AuthService.reset_password(
        db,
        request.token,
        request.new_password
    )

    if not success:

        raise HTTPException(
            status_code=400,
            detail=message
        )

    return {
        "message": message
    }