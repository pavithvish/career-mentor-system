from sqlalchemy import Column, Integer, String

from app.database.connection import Base


class Admin(Base):
    __tablename__ = "admin"

    admin_id = Column(Integer, primary_key=True, index=True)
    admin_name = Column(String(100), nullable=False)
    admin_email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)