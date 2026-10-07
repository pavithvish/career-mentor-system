from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class OrientationResult(Base):
    __tablename__ = "orientation_result"

    orientation_result_id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("assessment_attempt.attempt_id"), nullable=False)
    technical_score = Column(Integer, nullable=False)
    management_score = Column(Integer, nullable=False)
    orientation_result = Column(String(50), nullable=False)

    attempt = relationship("AssessmentAttempt", back_populates="orientation_result")