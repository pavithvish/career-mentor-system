from sqlalchemy import (
    Column,
    Integer,
    String,
    DECIMAL,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class CareerCompetency(Base):

    __tablename__ = "career_competency"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    career_competency_id = Column(
        Integer,
        primary_key=True,
        index=True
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
    # COMPETENCY
    # ============================================================

    competency_id = Column(
        Integer,
        ForeignKey("competency.competency_id"),
        nullable=False
    )

    # ============================================================
    # REQUIRED WEIGHT
    # ============================================================

    required_weight = Column(
        DECIMAL(5, 2),
        nullable=False
    )

    # ============================================================
    # REQUIRED LEVEL
    # ============================================================

    required_level = Column(
        String(50),
        nullable=False
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    career = relationship(
        "Career",
        back_populates="competencies"
    )

    competency = relationship(
        "Competency",
        back_populates="careers"
    )