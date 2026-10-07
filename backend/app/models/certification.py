from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Certification(Base):
    __tablename__ = "certification"

    certification_id = Column(Integer, primary_key=True, index=True)
    certification_name = Column(String(150), unique=True, nullable=False)

    students = relationship("StudentCertification", back_populates="certification")