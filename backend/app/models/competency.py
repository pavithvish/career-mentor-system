from sqlalchemy import (
    Column,
    Integer,
    String,
    Text
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class Competency(Base):

    __tablename__ = "competency"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    competency_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ============================================================
    # COMPETENCY NAME
    # ============================================================

    competency_name = Column(
        String(150),
        unique=True,
        nullable=False
    )

    # ============================================================
    # CATEGORY
    # ============================================================

    category = Column(
        String(100),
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
    # QUESTIONS
    # ============================================================

    questions = relationship(
        "Question",
        back_populates="competency"
    )

    # ============================================================
    # QUESTION → COMPETENCY MAPPINGS
    # ============================================================

    mappings = relationship(
        "CompetencyMapping",
        back_populates="competency"
    )

    # ============================================================
    # CAREER COMPETENCIES
    # ============================================================

    careers = relationship(
        "CareerCompetency",
        back_populates="competency"
    )

    # ============================================================
    # PROFILE → COMPETENCY MAPPINGS
    # ============================================================

    profile_mappings = relationship(
        "ProfileCompetencyMapping",
        back_populates="competency"
    )

    # ============================================================
    # COMPETENCY SCORES
    # ============================================================

    scores = relationship(
        "CompetencyScore",
        back_populates="competency"
    )