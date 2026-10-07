from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.auth.jwt_handler import verify_access_token
from app.auth.oauth2 import (
    student_oauth2_scheme,
    admin_oauth2_scheme
)

from app.repositories.student_repository import StudentRepository
from app.repositories.admin_repository import AdminRepository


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

    email = payload.get("sub")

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