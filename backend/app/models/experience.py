from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class Experience(Base):

    __tablename__ = "experience"

    # ========================================================
    # PRIMARY KEY
    # ========================================================

    experience_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ========================================================
    # STUDENT
    # ========================================================

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False
    )

    # ========================================================
    # HAS EXPERIENCE
    # ========================================================

    has_experience = Column(
        Boolean,
        nullable=False,
        default=True
    )

    # ========================================================
    # COMPANY / ORGANISATION
    # Maximum: 100 characters
    # ========================================================

    company_name = Column(
        String(100),
        nullable=False
    )

    # ========================================================
    # POSITION
    # Maximum: 100 characters
    # ========================================================

    position = Column(
        String(100),
        nullable=False
    )

    # ========================================================
    # DURATION
    # Example:
    # "May 2021 – December 2021"
    #
    # Maximum: 50 characters
    # ========================================================

    duration = Column(
        String(50),
        nullable=True
    )

    # ========================================================
    # DESCRIPTION
    # Maximum: 300 characters
    #
    # Stored as TEXT because MySQL TEXT does not impose a
    # small VARCHAR limit. The 300-character limit is handled
    # by Pydantic/frontend validation.
    # ========================================================

    description = Column(
        Text,
        nullable=True
    )

    # ========================================================
    # STUDENT RELATIONSHIP
    # ========================================================

    student = relationship(
        "Student",
        back_populates="experiences"
    )