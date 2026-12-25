
from datetime import datetime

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

    print("\n========== REGISTER ENDPOINT CALLED ==========")

    try:

        new_student = AuthService.register_student(
            db,
            student
        )

    except ValueError as e:

        raise HTTPException(
            status_code=409,
            detail=str(e)
        )

    except Exception as e:

        db.rollback()

        print(
            "REGISTRATION ERROR:",
            repr(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Registration could not be completed. Please try again."
        )

    print(
        "STUDENT CREATED:",
        new_student.student_id
    )

    print("REGISTER SYSTEM LOG TRIGGERED")

    # --------------------------------------------------------
    # RECORD REGISTRATION IN SYSTEM LOGS
    # --------------------------------------------------------

    try:

        log = SystemLogService.create_log(
            db=db,
            action="REGISTER",
            category="AUTH",
            description="A new student account was registered.",
            status="SUCCESS",
            actor_id=new_student.matric_no,
            actor_name=new_student.full_name,
            actor_role="STUDENT"
        )

        print(
            "REGISTER SYSTEM LOG SAVED:",
            log.log_id
        )

    except Exception as e:

        db.rollback()

        print(
            "REGISTER SYSTEM LOG ERROR:",
            repr(e)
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

    print("========== LOGIN ROUTER REACHED ==========")

    # Authenticate student
    token = AuthService.login_student(
        db,
        form_data.username,
        form_data.password
    )

    print("========== AUTH SERVICE COMPLETED ==========")

    # Check login credentials
    if token is None:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    # ------------------------------------------------------------
    # FIND STUDENT RECORD
    # ------------------------------------------------------------

    try:

        student = (
            db.query(Student)
            .filter(
                Student.email == form_data.username
            )
            .first()
        )

        if student is None:

            raise HTTPException(
                status_code=404,
                detail="Student record not found."
            )

        # --------------------------------------------------------
        # UPDATE LAST LOGIN TIME
        # --------------------------------------------------------

        student.last_login_at = datetime.now()

        db.commit()
        db.refresh(student)

        print(
            f"Last login updated for {student.email}: "
            f"{student.last_login_at}"
        )

        # --------------------------------------------------------
        # RECORD STUDENT LOGIN IN SYSTEM LOGS
        # --------------------------------------------------------

        try:

            log = SystemLogService.create_log(
                db=db,
                action="LOGIN",
                category="AUTH",
                description="Student logged into the system successfully.",
                status="SUCCESS",
                actor_id=student.matric_no,
                actor_name=student.full_name,
                actor_role="STUDENT"
            )

            print(
                "LOGIN SYSTEM LOG SAVED:",
                log.log_id
            )

        except Exception as e:

            db.rollback()

            print(
                "LOGIN SYSTEM LOG ERROR:",
                repr(e)
            )

    except HTTPException:
        raise

    except Exception:

        db.rollback()
        raise

    # ------------------------------------------------------------
    # RETURN AUTHENTICATION TOKEN
    # ------------------------------------------------------------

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
