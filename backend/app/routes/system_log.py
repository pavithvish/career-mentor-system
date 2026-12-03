
from datetime import date, datetime, time
from typing import Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query
)

from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.system_log_service import (
    SystemLogService
)

from app.schemas.system_log import (
    SystemLogResponse,
    SystemLogListResponse,
    SystemLogSummary
)

# IMPORTANT:
# Replace this import with the exact admin authentication
# dependency already used in your CMS if its name differs.
from app.auth.dependencies import get_current_admin


router = APIRouter(
    prefix="/system-logs",
    tags=["System Logs"]
)


@router.get(
    "/",
    response_model=SystemLogListResponse
)
def get_system_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),

    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,

    start_date: Optional[date] = None,
    end_date: Optional[date] = None,

    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date."
        )

    start_datetime = (
        datetime.combine(start_date, time.min)
        if start_date else None
    )

    end_datetime = (
        datetime.combine(end_date, time.max)
        if end_date else None
    )

    total, items = SystemLogService.get_logs(
        db=db,
        page=page,
        page_size=page_size,
        search=search,
        category=category.upper() if category else None,
        status=status.upper() if status else None,
        start_date=start_datetime,
        end_date=end_datetime
    )

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items
    }


@router.get(
    "/summary",
    response_model=SystemLogSummary
)
def get_system_log_summary(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):

    return SystemLogService.get_summary(db)


@router.get(
    "/{log_id}",
    response_model=SystemLogResponse
)
def get_system_log_details(
    log_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):

    from app.models.system_log import SystemLog

    log = db.query(SystemLog).filter(
        SystemLog.log_id == log_id
    ).first()

    if not log:
        raise HTTPException(
            status_code=404,
            detail="System log not found."
        )

    return log
