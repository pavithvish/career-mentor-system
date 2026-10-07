import os
import uuid

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    HTTPException
)

from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.student_service import StudentService

from app.schemas.student import StudentResponse

from app.auth.dependencies import get_current_student

from app.models.student import Student


router = APIRouter(
    prefix="/students",
    tags=["Students"]
)


# ============================================================
# GET ALL STUDENTS
# ============================================================

@router.get(
    "/",
    response_model=list[StudentResponse]
)
def read_students(
    db: Session = Depends(get_db)
):

    return StudentService.get_all_students(db)


# ============================================================
# GET CURRENT LOGGED-IN STUDENT
# ============================================================

@router.get(
    "/me",
    response_model=StudentResponse
)
def get_current_student_profile(
    current_student: Student = Depends(
        get_current_student
    )
):

    return current_student


# ============================================================
# UPLOAD / CHANGE PROFILE IMAGE
# ============================================================

@router.post(
    "/me/profile-image",
    response_model=StudentResponse
)
async def upload_profile_image(
    file: UploadFile = File(...),

    current_student: Student = Depends(
        get_current_student
    ),

    db: Session = Depends(get_db)
):

    # --------------------------------------------------------
    # Check file type
    # --------------------------------------------------------

    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/webp"
    }

    if file.content_type not in allowed_types:

        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed."
        )


    # --------------------------------------------------------
    # Create upload folder
    # --------------------------------------------------------

    upload_directory = "uploads/profile_images"

    os.makedirs(
        upload_directory,
        exist_ok=True
    )


    # --------------------------------------------------------
    # Create unique filename
    # --------------------------------------------------------

    extension = os.path.splitext(
        file.filename or ""
    )[1].lower()

    filename = (
        f"{current_student.student_id}_"
        f"{uuid.uuid4().hex}"
        f"{extension}"
    )


    file_path = os.path.join(
        upload_directory,
        filename
    )


    # --------------------------------------------------------
    # Save image
    # --------------------------------------------------------

    try:

        with open(
            file_path,
            "wb"
        ) as buffer:

            while True:

                chunk = await file.read(
                    1024 * 1024
                )

                if not chunk:
                    break

                buffer.write(chunk)

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Unable to save profile image."
        )


    # --------------------------------------------------------
    # Store path in database
    # --------------------------------------------------------

    image_url = (
        f"/uploads/profile_images/{filename}"
    )

    return StudentService.update_profile_image(
        db,
        current_student,
        image_url
    )