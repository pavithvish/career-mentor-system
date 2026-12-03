from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.auth.dependencies import get_current_admin

from app.models.admin import Admin

from app.schemas.admin_settings import (
    AdminProfileUpdate,
    AdminPasswordUpdate
)

from app.services.admin_settings_service import AdminSettingsService


router = APIRouter(
    prefix="/admin-settings",
    tags=["Admin Settings"]
)


# ==========================================
# GET ADMIN SETTINGS
# ==========================================

@router.get("/me")
def get_admin_settings(
    current_admin: Admin = Depends(get_current_admin)
):

    return AdminSettingsService.get_settings(
        current_admin
    )


# ==========================================
# UPDATE ADMIN PROFILE
# ==========================================

@router.put("/profile")
def update_admin_profile(
    data: AdminProfileUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):

    try:

        updated_admin = AdminSettingsService.update_profile(
            db,
            current_admin,
            data.admin_name
        )

        return {
            "message": "Admin profile updated successfully.",
            "admin": {
                "admin_id": updated_admin.admin_id,
                "admin_name": updated_admin.admin_name,
                "admin_email": updated_admin.admin_email
            }
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==========================================
# CHANGE ADMIN PASSWORD
# ==========================================

@router.put("/password")
def change_admin_password(
    data: AdminPasswordUpdate,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):

    try:

        result = AdminSettingsService.change_password(
            db=db,
            admin=current_admin,
            current_password=data.current_password,
            new_password=data.new_password,
            confirm_password=data.confirm_password
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )