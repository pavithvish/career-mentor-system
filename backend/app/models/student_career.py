from sqlalchemy import (
    Column,
    Integer,
    Boolean,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class StudentCareer(Base):

    __tablename__ = "student_career"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    student_career_id = Column(
        Integer,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    # ============================================================
    # STUDENT
    # ============================================================

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False
    )

    # ============================================================
    # CAREER
    # ============================================================

    career_id = Column(
        Integer,
        ForeignKey("career.career_id"),
        nullable=False
    )

    # ============================================================
    # PRIMARY CAREER
    # ============================================================

    is_primary = Column(
        Boolean,
        nullable=False,
        default=True
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    student = relationship(
        "Student",
        back_populates="careers"
    )

    career = relationship(
        "Career",
        back_populates="students"
    )