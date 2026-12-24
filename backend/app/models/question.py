from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Question(Base):
    __tablename__ = "question"

    question_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    competency_id = Column(
        Integer,
        ForeignKey("competency.competency_id"),
        nullable=True
    )

    section = Column(
        String(1),
        nullable=False
    )

    difficulty = Column(
        String(20),
        nullable=False
    )

    scenario = Column(
        Text,
        nullable=False
    )

    question_text = Column(
        Text,
        nullable=False
    )

    source = Column(
        String(150),
        nullable=True
    )

    reference = Column(
        String(255),
        nullable=True
    )

    status = Column(
        String(20),
        nullable=False
    )

    # ============================================================
    # COMPETENCY
    # ============================================================

    competency = relationship(
        "Competency",
        back_populates="questions"
    )

    # ============================================================
    # QUESTION OPTIONS
    # ============================================================

    options = relationship(
        "QuestionOption",
        back_populates="question"
    )

    # ============================================================
    # ASSESSMENT RESPONSES
    # ============================================================

    responses = relationship(
        "AssessmentResponse",
        back_populates="question"
    )

    # ============================================================
    # QUESTION → COMPETENCY MAPPING
    # ============================================================

    competency_mappings = relationship(
        "CompetencyMapping",
        back_populates="question"
    )


    assessment_assignments = relationship(
    "AssessmentAttemptQuestion",
    back_populates="question"
)