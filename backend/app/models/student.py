
from sqlalchemy import (
    Column,
    Integer,
    String,
    Enum,
    DateTime
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class Student(Base):

    __tablename__ = "student"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    student_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ============================================================
    # FULL NAME
    # ============================================================

    full_name = Column(
        String(100),
        nullable=False
    )

    # ============================================================
    # MATRIC NUMBER
    # ============================================================

    matric_no = Column(
        String(20),
        unique=True,
        nullable=False
    )

    # ============================================================
    # EMAIL
    # ============================================================

    email = Column(
        String(100),
        unique=True,
        nullable=False
    )

    # ============================================================
    # PASSWORD
    # ============================================================

    password_hash = Column(
        String(255),
        nullable=False
    )

    # ============================================================
    # PHONE NUMBER
    # ============================================================

    phone_number = Column(
        String(20),
        nullable=True
    )

    # ============================================================
    # GENDER
    # ============================================================

    gender = Column(
        String(20),
        nullable=True
    )

    # ============================================================
    # PROGRAMME
    # ============================================================

    programme = Column(
        String(100),
        nullable=False
    )

    # ============================================================
    # FACULTY
    # ============================================================

    faculty = Column(
        String(150),
        nullable=True
    )

    # ============================================================
    # YEAR OF STUDY
    # ============================================================

    year_of_study = Column(
        Integer,
        nullable=False
    )

    # ============================================================
    # STATUS
    # ============================================================

    status = Column(
        Enum(
            "Active",
            "Inactive"
        ),
        nullable=False
    )

    # ============================================================
    # LAST LOGIN
    # ============================================================

    last_login_at = Column(
        DateTime,
        nullable=True
    )

    # ============================================================
    # PROFILE IMAGE
    # ============================================================

    profile_image = Column(
        String(255),
        nullable=True
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    skills = relationship(
        "StudentSkill",
        back_populates="student"
    )

    certifications = relationship(
        "StudentCertification",
        back_populates="student"
    )

    projects = relationship(
        "Project",
        back_populates="student"
    )

    experiences = relationship(
        "Experience",
        back_populates="student"
    )

    careers = relationship(
        "StudentCareer",
        back_populates="student"
    )

    assessment_attempts = relationship(
        "AssessmentAttempt",
        back_populates="student"
    )

    notifications = relationship(
        "Notification",
        back_populates="student"
    )

    resume = relationship(
    "StudentResume",
    back_populates="student",
    uselist=False
)
