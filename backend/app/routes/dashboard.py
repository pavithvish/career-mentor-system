from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.services.dashboard_service import get_dashboard

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/{student_id}")
def dashboard(
    student_id: int,
    db: Session = Depends(get_db)
):
    return get_dashboard(
        db,
        student_id
    )