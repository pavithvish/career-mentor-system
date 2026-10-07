from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.history_service import get_student_history

router = APIRouter(
    prefix="/history",
    tags=["History"]
)

@router.get("/{student_id}")
def student_history(
    student_id: int,
    db: Session = Depends(get_db)
):
    return get_student_history(
        db,
        student_id
    )