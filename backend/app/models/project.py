from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Project(Base):
    __tablename__ = "project"

    project_id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("student.student_id"), nullable=False)
    project_name = Column(String(150), nullable=False)
    description = Column(Text)
    technologies_used = Column(Text)

    student = relationship("Student", back_populates="projects")