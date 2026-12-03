
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database.connection import get_db
from app.auth.dependencies import get_current_student, get_current_admin

from app.models.student import Student
from app.models.notification import Notification

from app.schemas.notification import (
    NotificationResponse,
    AdminNotificationCreate,
    AdminNotificationSendResponse,
    AdminNotificationStudentResponse,
    AdminNotificationHistoryResponse,
)


router = APIRouter(prefix="/notifications", tags=["Notifications"])


# =========================================================
# STUDENT ROUTES
# =========================================================

# GET all notifications for the logged-in student
@router.get("", response_model=list[NotificationResponse])
def get_notifications(
    current_student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    notifications = (
        db.query(Notification)
        .filter(Notification.student_id == current_student.student_id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    return notifications


# Mark a notification as read
@router.put("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_as_read(
    notification_id: int,
    current_student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.student_id == current_student.student_id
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


# =========================================================
# ADMIN ROUTES
# =========================================================

# GET active students for the admin recipient selection
@router.get(
    "/admin/students",
    response_model=list[AdminNotificationStudentResponse]
)
def get_students_for_notification(
    search: Optional[str] = Query(default=None),
    current_admin=Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Student).filter(Student.status == "Active")

    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Student.full_name.ilike(search_term),
                Student.matric_no.ilike(search_term),
                Student.email.ilike(search_term)
            )
        )

    students = query.order_by(Student.full_name.asc()).all()

    return students


# POST send notification to all active students or selected students
@router.post(
    "/admin/send",
    response_model=AdminNotificationSendResponse
)
def send_notification(
    notification_data: AdminNotificationCreate,
    current_admin=Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    # Validate title and message
    title = notification_data.title.strip()
    message = notification_data.message.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Notification title cannot be empty."
        )

    if not message:
        raise HTTPException(
            status_code=400,
            detail="Notification message cannot be empty."
        )

    # Get recipients
    if notification_data.recipient_type == "ALL":

        recipients = (
            db.query(Student)
            .filter(Student.status == "Active")
            .all()
        )

    elif notification_data.recipient_type == "SELECTED":

        student_ids = list(set(notification_data.student_ids or []))

        if not student_ids:
            raise HTTPException(
                status_code=400,
                detail="Please select at least one student."
            )

        recipients = (
            db.query(Student)
            .filter(
                Student.student_id.in_(student_ids),
                Student.status == "Active"
            )
            .all()
        )

        if len(recipients) != len(student_ids):
            raise HTTPException(
                status_code=400,
                detail="One or more selected students do not exist or are inactive."
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid recipient type."
        )

    if not recipients:
        raise HTTPException(
            status_code=404,
            detail="No active students found."
        )

    # Create one notification for each recipient
    new_notifications = []

    for student in recipients:
        notification = Notification(
            student_id=student.student_id,
            title=title,
            message=message,
            notification_type=notification_data.notification_type,
            is_read=False
        )

        new_notifications.append(notification)

    db.add_all(new_notifications)
    db.commit()

    for notification in new_notifications:
        db.refresh(notification)

    return AdminNotificationSendResponse(
        message="Notification sent successfully.",
        total_recipients=len(new_notifications),
        notification_ids=[
            notification.notification_id
            for notification in new_notifications
        ]
    )


# GET notification sending history
@router.get(
    "/admin/history",
    response_model=list[AdminNotificationHistoryResponse]
)
def get_notification_history(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    current_admin=Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    history = (
        db.query(
            Notification.notification_id,
            Notification.student_id,
            Student.full_name.label("student_name"),
            Student.matric_no,
            Notification.title,
            Notification.message,
            Notification.notification_type,
            Notification.is_read,
            Notification.created_at
        )
        .join(
            Student,
            Notification.student_id == Student.student_id
        )
        .order_by(
            Notification.created_at.desc(),
            Notification.notification_id.desc()
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    return [
        {
            "notification_id": item.notification_id,
            "student_id": item.student_id,
            "student_name": item.student_name,
            "matric_no": item.matric_no,
            "title": item.title,
            "message": item.message,
            "notification_type": item.notification_type,
            "is_read": item.is_read,
            "created_at": item.created_at
        }
        for item in history
    ]
