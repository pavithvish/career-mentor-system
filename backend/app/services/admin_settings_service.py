from sqlalchemy.orm import Session

from app.models.admin import Admin

from app.repositories.admin_repository import AdminRepository

from app.auth.hashing import (
    hash_password,
    verify_password
)


class AdminSettingsService:

    # ==========================================
    # GET ADMIN SETTINGS
    # ==========================================

    @staticmethod
    def get_settings(admin: Admin):

        return {
            "admin_id": admin.admin_id,
            "admin_name": admin.admin_name,
            "admin_email": admin.admin_email
        }

    # ==========================================
    # UPDATE ADMIN PROFILE
    # ==========================================

    @staticmethod
    def update_profile(
        db: Session,
        admin: Admin,
        admin_name: str
    ):

        if not admin_name.strip():
            raise ValueError("Admin name cannot be empty.")

        updated_admin = AdminRepository.update_profile(
            db,
            admin,
            admin_name.strip()
        )

        return updated_admin

    # ==========================================
    # CHANGE ADMIN PASSWORD
    # ==========================================

    @staticmethod
    def change_password(
        db: Session,
        admin: Admin,
        current_password: str,
        new_password: str,
        confirm_password: str
    ):

        # Verify current password

        if not verify_password(
            current_password,
            admin.password_hash
        ):
            raise ValueError("Current password is incorrect.")

        # Check new password

        if len(new_password) < 8:
            raise ValueError(
                "New password must contain at least 8 characters."
            )

        if new_password != confirm_password:
            raise ValueError(
                "New password and confirmation do not match."
            )

        if verify_password(
            new_password,
            admin.password_hash
        ):
            raise ValueError(
                "New password must be different from current password."
            )

        # Hash password

        password_hash = hash_password(new_password)

        # Save password

        AdminRepository.update_password(
            db,
            admin,
            password_hash
        )

        return {
            "message": "Admin password updated successfully."
        }