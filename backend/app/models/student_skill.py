from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database.connection import Base


class StudentSkill(Base):
    __tablename__ = "student_skill"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "skill_id",
            name="uq_student_skill"
        ),
    )

    student_skill_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False
    )

    skill_id = Column(
        Integer,
        ForeignKey("skill.skill_id"),
        nullable=False
    )

    proficiency_level = Column(
        String(50),
        nullable=False,
        default="Beginner"
    )

    student = relationship(
        "Student",
        back_populates="skills"
    )

    skill = relationship(
        "Skill",
        back_populates="students"
    )