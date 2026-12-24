
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    UniqueConstraint
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class AssessmentAttemptQuestion(Base):

    __tablename__ = "assessment_attempt_question"

    __table_args__ = (
        UniqueConstraint(
            "attempt_id",
            "question_id",
            name="uq_attempt_assigned_question"
        ),
        UniqueConstraint(
            "attempt_id",
            "section",
            "question_order",
            name="uq_attempt_section_order"
        ),
    )

    assignment_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    attempt_id = Column(
        Integer,
        ForeignKey("assessment_attempt.attempt_id"),
        nullable=False,
        index=True
    )

    question_id = Column(
        Integer,
        ForeignKey("question.question_id"),
        nullable=False,
        index=True
    )

    section = Column(
        String(1),
        nullable=False
    )

    question_order = Column(
        Integer,
        nullable=False
    )

    attempt = relationship(
        "AssessmentAttempt",
        back_populates="assigned_questions"
    )

    question = relationship(
        "Question",
        back_populates="assessment_assignments"
    )
