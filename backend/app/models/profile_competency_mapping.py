from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DECIMAL
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class ProfileCompetencyMapping(Base):
    __tablename__ = "profile_competency_mapping"

    mapping_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    keyword = Column(
        String(100),
        nullable=False
    )

    competency_id = Column(
        Integer,
        ForeignKey("competency.competency_id"),
        nullable=False
    )

    source_type = Column(
        String(30),
        nullable=False
    )

    weight = Column(
        DECIMAL(5, 2),
        nullable=False,
        default=1.00
    )

    status = Column(
        String(20),
        nullable=False,
        default="Active"
    )

    # ============================================================
    # RELATIONSHIP
    # ============================================================

    competency = relationship(
        "Competency",
        back_populates="profile_mappings"
    )