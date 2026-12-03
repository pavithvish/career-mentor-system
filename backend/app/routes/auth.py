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

from datetime import datetime
from app.models.student import Student
from app.services.system_log_service import SystemLogService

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
    print("========== REGISTER ENDPOINT CALLED ==========")

    new_student = AuthService.register_student(
        db,
        student
    )

    if new_student is None:
        print("Registration failed: Email already exists.")
        raise HTTPException(
            status_code=400,
            detail="Email already exists."
        )

    print("========== STUDENT CREATED ==========")

    SystemLogService.create_log(
        db=db,
        action="REGISTER",
        category="AUTH",
        description="A new student account was registered.",
        status="SUCCESS",
        actor_id=str(new_student.student_id),
       actor_name=new_student.full_name,
        actor_role="STUDENT"
    )

    print("========== REGISTER LOG SAVED ==========")

    return new_student

