from sqlalchemy.orm import Session

from app.models.student import Student

from app.repositories.settings_repository import SettingsRepository

from app.schemas.settings import (
    PhoneUpdate,
    GenderUpdate,
    EmailChangeRequest,
    EmailOTPVerify,
    PasswordChangeRequest,
)

from app.auth.hashing import (
    hash_password,
    verify_password,
)

from app.services.otp_service import OTPService
from app.services.email_service import EmailService


class SettingsService:

    # ============================================================
    # GET CURRENT STUDENT SETTINGS
    # ============================================================

    @staticmethod
    def get_settings(
        db: Session,
        current_student: Student
    ):

        student = SettingsRepository.get_student_by_id(
            db,
            current_student.student_id
        )

        if student is None:
            raise ValueError(
                "Student account not found."
            )

        return student


    # ============================================================
    # UPDATE PHONE NUMBER
    # ============================================================

    @staticmethod
    def update_phone_number(
        db: Session,
        current_student: Student,
        data: PhoneUpdate
    ):

        phone_number = data.phone_number.strip()

        if not phone_number:
            raise ValueError(
                "Phone number cannot be empty."
            )

        return SettingsRepository.update_phone_number(
            db,
            current_student,
            phone_number
        )


    # ============================================================
    # UPDATE GENDER
    # ============================================================

    @staticmethod
    def update_gender(
        db: Session,
        current_student: Student,
        data: GenderUpdate
    ):

        gender = data.gender.strip()

        if not gender:
            raise ValueError(
                "Gender cannot be empty."
            )

        return SettingsRepository.update_gender(
            db,
            current_student,
            gender
        )


    # ============================================================
    # REQUEST EMAIL CHANGE
    # ============================================================

    @staticmethod
    def request_email_change(
        db: Session,
        current_student: Student,
        data: EmailChangeRequest
    ):

        new_email = str(
            data.new_email
        ).strip().lower()

        # --------------------------------------------------------
        # Check empty email
        # --------------------------------------------------------

        if not new_email:
            raise ValueError(
                "New email address is required."
            )


        # --------------------------------------------------------
        # Check same email
        # --------------------------------------------------------

        if new_email == current_student.email.lower():

            raise ValueError(
                "The new email is the same as your current email."
            )


        # --------------------------------------------------------
        # Check whether email already exists
        # --------------------------------------------------------

        existing_student = SettingsRepository.get_student_by_email(
            db,
            new_email
        )

        if existing_student:

            raise ValueError(
                "This email address is already registered."
            )


        # --------------------------------------------------------
        # Generate OTP
        # --------------------------------------------------------

        otp = OTPService.create_otp(
            db=db,
            student_id=current_student.student_id,
            email=new_email,
            otp_type="EMAIL_CHANGE"
        )


        # --------------------------------------------------------
        # Send OTP to NEW email
        # --------------------------------------------------------

        email_sent = EmailService.send_email_change_otp(
            recipient_email=new_email,
            otp_code=otp.otp_code
        )


        # --------------------------------------------------------
        # Check email sending
        # --------------------------------------------------------

        if not email_sent:

            raise ValueError(
                "Unable to send verification email. Please try again."
            )


        return {
            "message": "Verification OTP sent successfully.",
            "new_email": new_email
        }


    # ============================================================
    # VERIFY EMAIL OTP
    # ============================================================

    @staticmethod
    def verify_email_otp(
        db: Session,
        current_student: Student,
        data: EmailOTPVerify
    ):

        new_email = str(
            data.new_email
        ).strip().lower()

        otp_code = data.otp.strip()


        # --------------------------------------------------------
        # Validate OTP format
        # --------------------------------------------------------

        if not otp_code:

            raise ValueError(
                "OTP is required."
            )


        if not otp_code.isdigit() or len(otp_code) != 6:

            raise ValueError(
                "OTP must be exactly 6 digits."
            )


        # --------------------------------------------------------
        # Check email is still available
        # --------------------------------------------------------

        existing_student = SettingsRepository.get_student_by_email(
            db,
            new_email
        )

        if existing_student:

            # Allow current student's existing email
            if existing_student.student_id != current_student.student_id:

                raise ValueError(
                    "This email address is already registered."
                )


        # --------------------------------------------------------
        # Verify OTP
        # --------------------------------------------------------

        otp_valid = OTPService.verify_otp(
            db=db,
            student_id=current_student.student_id,
            email=new_email,
            otp_code=otp_code,
            otp_type="EMAIL_CHANGE"
        )


        if not otp_valid:

            raise ValueError(
                "Invalid or expired OTP."
            )


        # --------------------------------------------------------
        # Update email only AFTER successful OTP verification
        # --------------------------------------------------------

        updated_student = SettingsRepository.update_email(
            db,
            current_student,
            new_email
        )


        return {
            "message": "Email address updated successfully.",
            "email": updated_student.email
        }


    # ============================================================
    # CHANGE PASSWORD
    # ============================================================

    @staticmethod
    def change_password(
        db: Session,
        current_student: Student,
        data: PasswordChangeRequest
    ):

        # --------------------------------------------------------
        # Check current password
        # --------------------------------------------------------

        password_match = verify_password(
            data.current_password,
            current_student.password_hash
        )

        if not password_match:

            raise ValueError(
                "Current password is incorrect."
            )


        # --------------------------------------------------------
        # Check new password confirmation
        # --------------------------------------------------------

        if data.new_password != data.confirm_password:

            raise ValueError(
                "New password and confirmation password do not match."
            )


        # --------------------------------------------------------
        # Check minimum password length
        # --------------------------------------------------------

        if len(data.new_password) < 8:

            raise ValueError(
                "New password must be at least 8 characters long."
            )


        # --------------------------------------------------------
        # Prevent same password
        # --------------------------------------------------------

        if verify_password(
            data.new_password,
            current_student.password_hash
        ):

            raise ValueError(
                "New password must be different from your current password."
            )


        # --------------------------------------------------------
        # Hash new password
        # --------------------------------------------------------

        new_password_hash = hash_password(
            data.new_password
        )


        # --------------------------------------------------------
        # Save new password
        # --------------------------------------------------------

        updated_student = SettingsRepository.update_password(
            db,
            current_student,
            new_password_hash
        )


        # --------------------------------------------------------
        # Send password changed confirmation
        # --------------------------------------------------------

        EmailService.send_password_changed_confirmation(
            recipient_email=current_student.email
        )


        return updated_student