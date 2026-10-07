from sqlalchemy import (
    Column,
    Integer,
    DECIMAL,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class CompetencyScore(Base):
    __tablename__ = "competency_score"

    competency_score_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    attempt_id = Column(
        Integer,
        ForeignKey("assessment_attempt.attempt_id"),
        nullable=False
    )

    competency_id = Column(
        Integer,
        ForeignKey("competency.competency_id"),
        nullable=False
    )

    score = Column(
        DECIMAL(5, 2),
        nullable=False
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    attempt = relationship(
        "AssessmentAttempt",
        back_populates="competency_scores"
    )

    competency = relationship(
        "Competency",
        back_populates="scores"
    )