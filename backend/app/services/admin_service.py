from sqlalchemy.orm import Session

from app.repositories.admin_repository import AdminRepository
from app.schemas.admin import AdminCreate

from app.auth.hashing import (
    hash_password,
    verify_password
)

from app.auth.jwt_handler import create_access_token


class AdminService:

    @staticmethod
    def register_admin(db: Session, admin: AdminCreate):

        existing_admin = AdminRepository.get_by_email(
            db,
            admin.admin_email
        )

        if existing_admin:
            return None

        admin.password = hash_password(admin.password)

        return AdminRepository.create(db, admin)

    @staticmethod
    def get_admin_by_email(db: Session, email: str):
        return AdminRepository.get_by_email(
            db,
            email
        )

    @staticmethod
    def login_admin(
        db: Session,
        email: str,
        password: str
    ):

        admin = AdminRepository.get_by_email(
            db,
            email
        )

        if not admin:
            return None

        if not verify_password(
            password,
            admin.password_hash
        ):
            return None

        access_token = create_access_token(
            data={
                "sub": admin.admin_email,
                "admin_id": admin.admin_id,
                "role": "admin"
            }
        )

        return {
            "access_token": access_token,
            "token_type": "bearer"
        }