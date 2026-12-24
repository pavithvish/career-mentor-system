from sqlalchemy import Column, Integer, DateTime, String, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class AssessmentAttempt(Base):
    __tablename__ = "assessment_attempt"

    attempt_id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False
    )

    attempt_date = Column(
        DateTime,
        nullable=False
    )

    status = Column(
        String(20),
        nullable=False
    )

    student = relationship(
        "Student",
        back_populates="assessment_attempts"
    )

    responses = relationship(
        "AssessmentResponse",
        back_populates="attempt"
    )

    orientation_result = relationship(
        "OrientationResult",
        back_populates="attempt",
        uselist=False
    )

    competency_scores = relationship(
        "CompetencyScore",
        back_populates="attempt"
    )

    career_results = relationship(
        "CareerResult",
        back_populates="attempt"
    )

    assigned_questions = relationship(
    "AssessmentAttemptQuestion",
    back_populates="attempt",
    cascade="all, delete-orphan"
)