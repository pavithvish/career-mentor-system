
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class Career(Base):

    __tablename__ = "career"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    career_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ============================================================
    # CAREER NAME
    # ============================================================

    career_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    # ============================================================
    # CAREER TYPE
    # ============================================================

    career_type = Column(
        String(50),
        nullable=False
    )

    # ============================================================
    # DESCRIPTION
    # ============================================================

    description = Column(
        Text,
        nullable=True
    )

    # ============================================================
    # O*NET OCCUPATION CODE
    # ============================================================

    onet_code = Column(
        String(20),
        nullable=True,
      
    )

    # ============================================================
    # CAREER COMPETENCIES
    # ============================================================

    competencies = relationship(
        "CareerCompetency",
        back_populates="career"
    )

    # ============================================================
    # STUDENTS
    # ============================================================

    students = relationship(
        "StudentCareer",
        back_populates="career"
    )
