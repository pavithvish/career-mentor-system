from sqlalchemy import Column, Integer, DECIMAL, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class CareerResult(Base):
    __tablename__ = "career_result"

    career_result_id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("assessment_attempt.attempt_id"), nullable=False)
    career_id = Column(Integer, ForeignKey("career.career_id"), nullable=False)
    suitability_score = Column(DECIMAL(5,2), nullable=False)
    recommendation_rank = Column(Integer, nullable=False)

    attempt = relationship("AssessmentAttempt", back_populates="career_results")
    career = relationship("Career")