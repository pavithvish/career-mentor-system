from datetime import datetime, timedelta, timezone

from jose import jwt, JWTError

from app.core.config import settings


# ============================================================
# CREATE ACCESS TOKEN
# ============================================================

def create_access_token(data: dict):

    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({
        "exp": expire
    })

    token = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    print("===================================")
    print("JWT CREATED")
    print("Algorithm:", settings.ALGORITHM)
    print("Token created successfully")
    print("Payload:", to_encode)
    print("===================================")

    return token


# ============================================================
# CREATE PASSWORD RESET TOKEN
# ============================================================

def create_password_reset_token(
    email: str,
    student_id: int
):

    to_encode = {
        "sub": email,
        "student_id": student_id,
        "token_type": "password_reset"
    }

    # Password reset link is valid for 30 minutes
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=30
    )

    to_encode.update({
        "exp": expire
    })

    token = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    print("===================================")
    print("PASSWORD RESET TOKEN CREATED")
    print("Student ID:", student_id)
    print("Email:", email)
    print("Expires:", expire)
    print("===================================")

    return token


# ============================================================
# VERIFY ACCESS TOKEN
# ============================================================

def verify_access_token(token: str):

    try:

        print("===================================")
        print("JWT VERIFICATION")
        print("===================================")

        print(
            "Token received:",
            bool(token)
        )

        print(
            "Token length:",
            len(token) if token else 0
        )

        print(
            "Algorithm:",
            settings.ALGORITHM
        )

        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[
                settings.ALGORITHM
            ]
        )

        print(
            "JWT decoded successfully"
        )

        print(
            "Payload:",
            payload
        )

        print("===================================")

        return payload

    except JWTError as e:

        print("===================================")
        print("JWT VERIFICATION FAILED")
        print("===================================")

        print(
            "JWT Error:",
            repr(e)
        )

        print(
            "Algorithm:",
            settings.ALGORITHM
        )

        print("===================================")

        return None

    except Exception as e:

        print("===================================")
        print("UNEXPECTED JWT ERROR")
        print("===================================")

        print(
            "Error:",
            repr(e)
        )

        print("===================================")

        return None


# ============================================================
# VERIFY PASSWORD RESET TOKEN
# ============================================================

def verify_password_reset_token(token: str):

    try:

        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[
                settings.ALGORITHM
            ]
        )

        # Make sure this is specifically a password
        # reset token and not a normal login token.

        if payload.get("token_type") != "password_reset":

            print(
                "Invalid token type."
            )

            return None

        return payload

    except JWTError as e:

        print("===================================")
        print("PASSWORD RESET TOKEN INVALID")
        print("===================================")

        print(
            "JWT Error:",
            repr(e)
        )

        print("===================================")

        return None

    except Exception as e:

        print("===================================")
        print("PASSWORD RESET TOKEN ERROR")
        print("===================================")

        print(
            "Error:",
            repr(e)
        )

        print("===================================")

        return None