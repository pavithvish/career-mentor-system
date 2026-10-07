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