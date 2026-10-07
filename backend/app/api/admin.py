from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.admin_service import AdminService
from app.auth.dependencies import get_current_admin
from app.models.admin import Admin

from app.schemas.admin import (
    AdminCreate,
    AdminResponse
)

from app.schemas.auth import Token


router = APIRouter(
    prefix="/admins",
    tags=["Admins"]
)


@router.post(
    "/register",
    response_model=AdminResponse
)
def register_admin(
    admin: AdminCreate,
    db: Session = Depends(get_db)
):

    new_admin = AdminService.register_admin(
        db,
        admin
    )

    if new_admin is None:
        raise HTTPException(
            status_code=400,
            detail="Admin email already exists."
        )

    return new_admin


@router.post(
    "/login",
    response_model=Token
)
def login_admin(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    token = AdminService.login_admin(
        db,
        form_data.username,
        form_data.password
    )

    if token is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid admin email or password."
        )

    return token

@router.get(
    "/me",
    response_model=AdminResponse
)
def read_current_admin(
    current_admin: Admin = Depends(get_current_admin)
):
    return current_admin