from sqlalchemy import Column, Integer, String, DECIMAL, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class ONetRequirement(Base):
    __tablename__ = "o_net_requirement"

    requirement_id = Column(Integer, primary_key=True, index=True)
    career_id = Column(Integer, ForeignKey("career.career_id"), nullable=False)
    competency_id = Column(Integer, ForeignKey("competency.competency_id"), nullable=False)
    required_level = Column(String(50), nullable=False)
    importance_level = Column(DECIMAL(5,2), nullable=False)

    career = relationship("Career")
    competency = relationship("Competency")