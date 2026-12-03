from sqlalchemy.orm import Session

from app.models.admin import Admin
from app.schemas.admin import AdminCreate


class AdminRepository:

    @staticmethod
    def get_by_email(db: Session, email: str):
        return db.query(Admin).filter(
            Admin.admin_email == email
        ).first()

    @staticmethod
    def get_by_id(db: Session, admin_id: int):
        return db.query(Admin).filter(
            Admin.admin_id == admin_id
        ).first()

    @staticmethod
    def create(db: Session, admin: AdminCreate):

        db_admin = Admin(
            admin_name=admin.admin_name,
            admin_email=admin.admin_email,
            password_hash=admin.password
        )

        db.add(db_admin)
        db.commit()
        db.refresh(db_admin)

        return db_admin

    # UPDATE ADMIN PROFILE

    @staticmethod
    def update_profile(
        db: Session,
        admin: Admin,
        admin_name: str
    ):

        admin.admin_name = admin_name

        db.commit()
        db.refresh(admin)

        return admin

    # UPDATE ADMIN PASSWORD

    @staticmethod
    def update_password(
        db: Session,
        admin: Admin,
        password_hash: str
    ):

        admin.password_hash = password_hash

        db.commit()
        db.refresh(admin)

        return admin