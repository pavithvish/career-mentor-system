from email.message import EmailMessage
import smtplib

from app.core.config import settings


class EmailService:

    # ========================================================
    # GENERAL EMAIL
    # ========================================================

    @staticmethod
    def send_email(
        recipient_email: str,
        subject: str,
        body: str
    ):

        message = EmailMessage()

        message["From"] = settings.MAIL_FROM
        message["To"] = recipient_email
        message["Subject"] = subject

        message.set_content(body)

        try:

            with smtplib.SMTP(
                settings.MAIL_SERVER,
                settings.MAIL_PORT
            ) as server:

                if settings.MAIL_STARTTLS:
                    server.starttls()

                server.login(
                    settings.MAIL_USERNAME,
                    settings.MAIL_PASSWORD
                )

                server.send_message(
                    message
                )

            print("================================")
            print("EMAIL SENT SUCCESSFULLY")
            print("To:", recipient_email)
            print("Subject:", subject)
            print("================================")

            return True

        except Exception as e:

            print("================================")
            print("EMAIL ERROR")
            print("================================")
            print("Error:", repr(e))
            print("================================")

            return False


    # ========================================================
    # EMAIL CHANGE OTP
    # ========================================================

    @staticmethod
    def send_email_change_otp(
        recipient_email: str,
        otp_code: str
    ):

        subject = "CMS Email Verification"

        body = f"""
Hello,

You requested to change the email address associated with your Career Mentor System account.

Your verification OTP is:

{otp_code}

This OTP is valid for 10 minutes.

If you did not request this change, please ignore this email.

Regards,
Career Mentor System (CMS)
"""

        return EmailService.send_email(
            recipient_email=recipient_email,
            subject=subject,
            body=body
        )


    # ========================================================
    # PASSWORD CHANGED CONFIRMATION
    # ========================================================

    @staticmethod
    def send_password_changed_confirmation(
        recipient_email: str
    ):

        subject = "CMS Password Changed"

        body = """
Hello,

Your Career Mentor System account password has been
successfully changed.

If you made this change, no further action is required.

If you did not change your password, please contact the system
administrator immediately.

Regards,
Career Mentor System (CMS)
"""

        return EmailService.send_email(
            recipient_email=recipient_email,
            subject=subject,
            body=body
        )


    # ========================================================
    # PASSWORD RESET LINK
    # ========================================================

    @staticmethod
    def send_password_reset_link(
        recipient_email: str,
        reset_link: str
    ):

        subject = "CMS Password Reset"

        body = f"""
Hello,

We received a request to reset the password for your
Career Mentor System (CMS) account.

Please click the link below to create a new password:

{reset_link}

This password reset link is valid for 30 minutes.

If you did not request a password reset, please ignore this email.

For your security, do not share this link with anyone.

Regards,
Career Mentor System (CMS)
"""

        return EmailService.send_email(
            recipient_email=recipient_email,
            subject=subject,
            body=body
        )