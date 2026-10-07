from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.services.result_service import get_result

router = APIRouter(
    prefix="/results",
    tags=["Results"]
)


@router.get("/{attempt_id}")
def get_student_result(
    attempt_id: int,
    db: Session = Depends(get_db)
):
    return get_result(db, attempt_id)