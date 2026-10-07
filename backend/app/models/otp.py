from sqlalchemy import Column, Integer, String, DateTime, Boolean

from app.database.connection import Base


class OTPVerification(Base):

    __tablename__ = "otp_verification"

    # ============================================================
    # PRIMARY KEY
    # ============================================================

    otp_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # ============================================================
    # STUDENT
    # ============================================================

    student_id = Column(
        Integer,
        nullable=False,
        index=True
    )

    # ============================================================
    # EMAIL BEING VERIFIED
    # ============================================================

    email = Column(
        String(100),
        nullable=False
    )

    # ============================================================
    # OTP CODE
    # ============================================================

    otp_code = Column(
        String(6),
        nullable=False
    )

    # ============================================================
    # OTP TYPE
    # ============================================================
    #
    # EMAIL_CHANGE
    # PASSWORD_CHANGE
    #

    otp_type = Column(
        String(30),
        nullable=False
    )

    # ============================================================
    # EXPIRATION TIME
    # ============================================================

    expires_at = Column(
        DateTime,
        nullable=False
    )

    # ============================================================
    # USED STATUS
    # ============================================================

    is_used = Column(
        Boolean,
        default=False,
        nullable=False
    )

    # ============================================================
    # CREATED TIME
    # ============================================================

    created_at = Column(
        DateTime,
        nullable=False
    )