from sqlalchemy import (
    Column,
    Integer,
    Text,
    String,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class QuestionOption(Base):
    __tablename__ = "question_option"

    option_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    question_id = Column(
        Integer,
        ForeignKey("question.question_id"),
        nullable=False
    )

    option_label = Column(
        String(1),
        nullable=False
    )

    option_text = Column(
        Text,
        nullable=False
    )

    technical_score = Column(
        Integer,
        nullable=True
    )

    management_score = Column(
        Integer,
        nullable=True
    )

    competency_score = Column(
        Integer,
        nullable=True
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    question = relationship(
        "Question",
        back_populates="options"
    )

    responses = relationship(
        "AssessmentResponse",
        back_populates="option"
    )