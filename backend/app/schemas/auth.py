from pydantic import BaseModel, EmailStr


# =========================================================
# LOGIN
# =========================================================

class LoginRequest(BaseModel):

    email: EmailStr

    password: str


# =========================================================
# ACCESS TOKEN
# =========================================================

class Token(BaseModel):

    access_token: str

    token_type: str = "bearer"


# =========================================================
# FORGOT PASSWORD
# =========================================================

class ForgotPasswordRequest(BaseModel):

    email: EmailStr


# =========================================================
# RESET PASSWORD
# =========================================================

class ResetPasswordRequest(BaseModel):

    token: str

    new_password: str