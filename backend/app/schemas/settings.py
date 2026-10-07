from pydantic import BaseModel, EmailStr


# ============================================================
# UPDATE PHONE NUMBER
# ============================================================

class PhoneUpdate(BaseModel):
    phone_number: str


# ============================================================
# UPDATE GENDER
# ============================================================

class GenderUpdate(BaseModel):
    gender: str


# ============================================================
# REQUEST EMAIL CHANGE
# ============================================================

class EmailChangeRequest(BaseModel):
    new_email: EmailStr


# ============================================================
# VERIFY EMAIL OTP
# ============================================================

class EmailOTPVerify(BaseModel):
    new_email: EmailStr
    otp: str


# ============================================================
# CHANGE PASSWORD
# ============================================================

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str


# ============================================================
# PASSWORD CHANGE CONFIRMATION
# ============================================================

class PasswordChangeConfirm(BaseModel):
    otp: str