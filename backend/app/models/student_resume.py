from sqlalchemy import Column, Integer, ForeignKey, JSON
from sqlalchemy.orm import relationship

from app.database.connection import Base


class StudentResume(Base):
    __tablename__ = "student_resume"

    resume_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False,
        unique=True
    )

    resume_data = Column(
        JSON,
        nullable=False
    )

    student = relationship(
        "Student",
        back_populates="resume"
    )