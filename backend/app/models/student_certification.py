from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    Date
)

from sqlalchemy.orm import relationship

from app.database.connection import Base


class StudentCertification(Base):

    __tablename__ = "student_certification"

    # ========================================================
    # PRIMARY KEY
    # ========================================================

    student_certification_id = Column(
        Integer,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    # ========================================================
    # STUDENT
    # ========================================================

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False
    )

    # ========================================================
    # CERTIFICATION
    #
    # Links to the certification master table.
    # The certification name should come from the
    # Certification table, NOT be stored again here.
    # ========================================================

    certification_id = Column(
        Integer,
        ForeignKey("certification.certification_id"),
        nullable=False
    )

    # ========================================================
    # CERTIFICATE TYPE
    #
    # PARTICIPATION / CREDLY
    # ========================================================

    certificate_type = Column(
        String(50),
        nullable=False,
        default="Normal"
    )

    # ========================================================
    # ISSUER
    # ========================================================

    issuer = Column(
        String(100),
        nullable=True
    )

    # ========================================================
    # ISSUE DATE
    # ========================================================

    issue_date = Column(
        Date,
        nullable=True
    )

    # ========================================================
    # CREDENTIAL ID
    # ========================================================

    credential_id = Column(
        String(150),
        nullable=True
    )

    # ========================================================
    # CERTIFICATE URL
    #
    # Used for normal/participation certificates if needed.
    # ========================================================

    certificate_url = Column(
        String(500),
        nullable=True
    )

    # ========================================================
    # CREDLY URL
    #
    # Used for CREDLY badges.
    # ========================================================

    credly_url = Column(
        String(500),
        nullable=True
    )

    # ========================================================
    # STUDENT RELATIONSHIP
    # ========================================================

    student = relationship(
        "Student",
        back_populates="certifications"
    )

    # ========================================================
    # CERTIFICATION RELATIONSHIP
    # ========================================================

    certification = relationship(
        "Certification",
        back_populates="students"
    )