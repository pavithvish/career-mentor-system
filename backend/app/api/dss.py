from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.services.dss_service import generate_dss_result


router = APIRouter(
    prefix="/dss",
    tags=["DSS"]
)


@router.post("/generate/{attempt_id}")
def generate_dss(
    attempt_id: int,
    db: Session = Depends(get_db)
):
    return generate_dss_result(
        db,
        attempt_id
    )