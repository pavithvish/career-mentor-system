from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student

from app.services.result_service import (
    get_latest_result,
    get_student_result
)

router = APIRouter(
    prefix="/results",
    tags=["Results"]
)


# ============================================================
# GET LATEST COMPLETED RESULT
# ============================================================

@router.get("/latest")
def view_latest_result(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):
    return get_latest_result(
        db,
        current_student.student_id
    )


# ============================================================
# GET RESULT BY ATTEMPT ID
# ============================================================

@router.get("/{attempt_id}")
def view_result(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):
    return get_student_result(
        db,
        attempt_id,
        current_student.student_id
    )