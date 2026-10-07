from sqlalchemy import (
    Column,
    Integer,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class CompetencyMapping(Base):
    __tablename__ = "competency_mapping"

    mapping_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    question_id = Column(
        Integer,
        ForeignKey("question.question_id"),
        nullable=False
    )

    competency_id = Column(
        Integer,
        ForeignKey("competency.competency_id"),
        nullable=False
    )

    marks = Column(
        Integer,
        nullable=False
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    question = relationship(
        "Question",
        back_populates="competency_mappings"
    )

    competency = relationship(
        "Competency",
        back_populates="mappings"
    )