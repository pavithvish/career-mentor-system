
from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.auth.jwt_handler import verify_access_token

from app.auth.oauth2 import (
    student_oauth2_scheme,
    admin_oauth2_scheme
)

from app.repositories.student_repository import StudentRepository
from app.repositories.admin_repository import AdminRepository


# =====================================================
# BEARER AUTHENTICATION
# =====================================================

bearer_scheme = HTTPBearer(auto_error=False)


# =====================================================
# CURRENT STUDENT
# =====================================================

def get_current_student(
    token: str = Depends(student_oauth2_scheme),
    db: Session = Depends(get_db)
):

    payload = verify_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid token."
        )

    email = payload.get("sub")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Invalid token payload."
        )

    student = StudentRepository.get_by_email(
        db,
        email
    )

    if student is None:
        raise HTTPException(
            status_code=401,
            detail="Student not found."
        )

    return student


# =====================================================
# CURRENT ADMIN
# =====================================================

def get_current_admin(
    token: str = Depends(admin_oauth2_scheme),
    db: Session = Depends(get_db)
):

    payload = verify_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid token."
        )

    # Verify admin role
    if payload.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required."
        )

    email = payload.get("sub")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Invalid token payload."
        )

    admin = AdminRepository.get_by_email(
        db,
        email
    )

    if admin is None:
        raise HTTPException(
            status_code=401,
            detail="Admin not found."
        )

    return admin


# =====================================================
# STUDENT OR ADMIN AUTHENTICATION
# =====================================================

def get_current_student_or_admin(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    db: Session = Depends(get_db)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required."
        )

    token = credentials.credentials

    payload = verify_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid token."
        )

    email = payload.get("sub")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Invalid token payload."
        )

    role = payload.get("role")

    if role == "admin":

        admin = AdminRepository.get_by_email(
            db,
            email
        )

        if admin is not None:
            return admin

    else:

        student = StudentRepository.get_by_email(
            db,
            email
        )

        if student is not None:
            return student

    raise HTTPException(
        status_code=401,
        detail="User not found or invalid account."
    )
