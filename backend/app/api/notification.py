from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student
from app.models.notification import Notification

from app.schemas.notification import NotificationResponse


router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


# ============================================================
# GET STUDENT NOTIFICATIONS
# ============================================================

@router.get(
    "",
    response_model=list[NotificationResponse]
)
def get_notifications(
    current_student: Student = Depends(
        get_current_student
    ),
    db: Session = Depends(get_db)
):

    notifications = (
        db.query(Notification)
        .filter(
            Notification.student_id
            == current_student.student_id
        )
        .order_by(
            Notification.created_at.desc()
        )
        .all()
    )

    return notifications


# ============================================================
# MARK NOTIFICATION AS READ
# ============================================================

@router.put(
    "/{notification_id}/read",
    response_model=NotificationResponse
)
def mark_notification_as_read(
    notification_id: int,

    current_student: Student = Depends(
        get_current_student
    ),

    db: Session = Depends(get_db)
):

    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id
            == notification_id,

            Notification.student_id
            == current_student.student_id
        )
        .first()
    )

    if not notification:

        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    notification.is_read = True

    db.commit()

    db.refresh(notification)

    return notification