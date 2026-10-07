import secrets
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.repositories.otp_repository import OTPRepository


class OTPService:

    # ============================================================
    # OTP VALIDITY
    # ============================================================

    OTP_EXPIRY_MINUTES = 10


    # ============================================================
    # GENERATE 6-DIGIT OTP
    # ============================================================

    @staticmethod
    def generate_otp():

        return str(
            secrets.randbelow(900000) + 100000
        )


    # ============================================================
    # CREATE AND STORE OTP
    # ============================================================

    @staticmethod
    def create_otp(
        db: Session,
        student_id: int,
        email: str,
        otp_type: str
    ):

        # --------------------------------------------------------
        # Invalidate previous OTPs of the same type
        # --------------------------------------------------------

        OTPRepository.invalidate_old_otps(
            db,
            student_id,
            otp_type
        )

        # --------------------------------------------------------
        # Generate new OTP
        # --------------------------------------------------------

        otp_code = OTPService.generate_otp()

        # --------------------------------------------------------
        # Set expiration time
        # --------------------------------------------------------

        expires_at = datetime.utcnow() + timedelta(
            minutes=OTPService.OTP_EXPIRY_MINUTES
        )

        # --------------------------------------------------------
        # Store OTP
        # --------------------------------------------------------

        otp = OTPRepository.create_otp(
            db=db,
            student_id=student_id,
            email=email,
            otp_code=otp_code,
            otp_type=otp_type,
            expires_at=expires_at
        )

        return otp


    # ============================================================
    # VERIFY OTP
    # ============================================================

    @staticmethod
    def verify_otp(
        db: Session,
        student_id: int,
        email: str,
        otp_code: str,
        otp_type: str
    ):

        # --------------------------------------------------------
        # Clean OTP
        # --------------------------------------------------------

        otp_code = otp_code.strip()

        # --------------------------------------------------------
        # OTP must be exactly 6 digits
        # --------------------------------------------------------

        if not otp_code.isdigit() or len(otp_code) != 6:

            return False


        # --------------------------------------------------------
        # Find latest unused OTP
        # --------------------------------------------------------

        otp = OTPRepository.get_latest_otp(
            db=db,
            student_id=student_id,
            email=email,
            otp_type=otp_type
        )

        if otp is None:

            return False


        # --------------------------------------------------------
        # Check OTP code
        # --------------------------------------------------------

        if otp.otp_code != otp_code:

            return False


        # --------------------------------------------------------
        # Check expiration
        # --------------------------------------------------------

        if datetime.utcnow() > otp.expires_at:

            return False


        # --------------------------------------------------------
        # Mark OTP as used
        # --------------------------------------------------------

        OTPRepository.mark_as_used(
            db,
            otp
        )

        return True