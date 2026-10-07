from datetime import datetime

from sqlalchemy.orm import Session

from app.models.otp import OTPVerification


class OTPRepository:

    # ============================================================
    # CREATE OTP
    # ============================================================

    @staticmethod
    def create_otp(
        db: Session,
        student_id: int,
        email: str,
        otp_code: str,
        otp_type: str,
        expires_at: datetime
    ):

        otp = OTPVerification(
            student_id=student_id,
            email=email,
            otp_code=otp_code,
            otp_type=otp_type,
            expires_at=expires_at,
            is_used=False,
            created_at=datetime.utcnow()
        )

        db.add(otp)
        db.commit()
        db.refresh(otp)

        return otp


    # ============================================================
    # GET LATEST OTP
    # ============================================================

    @staticmethod
    def get_latest_otp(
        db: Session,
        student_id: int,
        email: str,
        otp_type: str
    ):

        return (
            db.query(OTPVerification)
            .filter(
                OTPVerification.student_id == student_id,
                OTPVerification.email == email,
                OTPVerification.otp_type == otp_type,
                OTPVerification.is_used == False
            )
            .order_by(
                OTPVerification.created_at.desc()
            )
            .first()
        )


    # ============================================================
    # MARK OTP AS USED
    # ============================================================

    @staticmethod
    def mark_as_used(
        db: Session,
        otp: OTPVerification
    ):

        otp.is_used = True

        db.commit()
        db.refresh(otp)

        return otp


    # ============================================================
    # INVALIDATE OLD OTPS
    # ============================================================

    @staticmethod
    def invalidate_old_otps(
        db: Session,
        student_id: int,
        otp_type: str
    ):

        old_otps = (
            db.query(OTPVerification)
            .filter(
                OTPVerification.student_id == student_id,
                OTPVerification.otp_type == otp_type,
                OTPVerification.is_used == False
            )
            .all()
        )

        for otp in old_otps:
            otp.is_used = True

        db.commit()

        return old_otps