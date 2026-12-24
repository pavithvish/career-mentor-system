
from sqlalchemy import (
    Column,
    Integer,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


class AssessmentResponse(Base):
    __tablename__ = "assessment_response"

    __table_args__ = (
        UniqueConstraint(
            "attempt_id",
            "question_id",
            name="uq_attempt_question"
        ),
    )

    response_id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(
        Integer,
        ForeignKey("assessment_attempt.attempt_id"),
        nullable=False
    )
    question_id = Column(
        Integer,
        ForeignKey("question.question_id"),
        nullable=False
    )
    option_id = Column(
        Integer,
        ForeignKey("question_option.option_id"),
        nullable=False
    )

    attempt = relationship("AssessmentAttempt", back_populates="responses")
    question = relationship("Question", back_populates="responses")
    option = relationship("QuestionOption", back_populates="responses")
