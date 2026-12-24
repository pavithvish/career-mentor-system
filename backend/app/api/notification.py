
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from app.database.connection import get_db
from app.auth.dependencies import (
    get_current_student,
    get_current_admin
)

from app.models.student import Student
from app.models.notification import Notification
from app.models.notification_batch import NotificationBatch

from app.schemas.notification import (
    NotificationResponse,
    AdminNotificationCreate,
    AdminNotificationSendResponse,
    AdminNotificationStudentResponse,
    AdminNotificationBatchListResponse,
    AdminNotificationRecipientListResponse
)

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


# ============================================================
# STUDENT - GET NOTIFICATIONS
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
# STUDENT - MARK NOTIFICATION AS READ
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


# ============================================================
# ADMIN - GET ACTIVE STUDENTS
# ============================================================

@router.get(
    "/admin/students",
    response_model=list[AdminNotificationStudentResponse]
)
def get_active_students_for_notification(
    search: str | None = Query(
        default=None
    ),

    current_admin=Depends(get_current_admin),

    db: Session = Depends(get_db)
):

    query = (
        db.query(Student)
        .filter(
            Student.status == "Active"
        )
    )

    if search and search.strip():

        keyword = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Student.full_name.ilike(keyword),
                Student.matric_no.ilike(keyword),
                Student.email.ilike(keyword)
            )
        )

    students = (
        query
        .order_by(Student.full_name.asc())
        .all()
    )

    return students


# ============================================================
# ADMIN - SEND NOTIFICATION
# ============================================================

@router.post(
    "/admin/send",
    response_model=AdminNotificationSendResponse
)
def send_notification(
    request: AdminNotificationCreate,

    current_admin=Depends(get_current_admin),

    db: Session = Depends(get_db)
):

    title = request.title.strip()
    message = request.message.strip()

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

    notification_type = request.notification_type.strip()

    if not notification_type:
        raise HTTPException(
            status_code=400,
            detail="Notification type cannot be empty."
        )

    # --------------------------------------------------------
    # GET RECIPIENTS
    # --------------------------------------------------------

    if request.recipient_type == "ALL":

        students = (
            db.query(Student)
            .filter(Student.status == "Active")
            .all()
        )

    elif request.recipient_type == "SELECTED":

        if not request.student_ids:
            raise HTTPException(
                status_code=400,
                detail="Please select at least one student."
            )

        selected_ids = list(
            dict.fromkeys(request.student_ids)
        )

        students = (
            db.query(Student)
            .filter(
                Student.student_id.in_(selected_ids),
                Student.status == "Active"
            )
            .all()
        )

        if len(students) != len(selected_ids):
            raise HTTPException(
                status_code=400,
                detail="Some selected students do not exist or are inactive."
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid recipient type."
        )

    if not students:
        raise HTTPException(
            status_code=404,
            detail="No active students found."
        )

    # --------------------------------------------------------
    # CREATE NOTIFICATION BATCH
    # --------------------------------------------------------

    try:

        batch = NotificationBatch(
            title=title,
            message=message,
            notification_type=notification_type,
            recipient_type=request.recipient_type,
            total_recipients=len(students)
        )

        db.add(batch)

        # Generate batch_id before creating student notifications
        db.flush()

        # ----------------------------------------------------
        # CREATE INDIVIDUAL STUDENT NOTIFICATIONS
        # ----------------------------------------------------

        notifications = []

        for student in students:

            notification = Notification(
                student_id=student.student_id,
                batch_id=batch.batch_id,
                title=title,
                message=message,
                notification_type=notification_type,
                is_read=False
            )

            notifications.append(notification)

        db.add_all(notifications)

        db.commit()

        for notification in notifications:
            db.refresh(notification)

        return {
            "message": "Notifications sent successfully.",
            "total_recipients": len(notifications),
            "notification_ids": [
                notification.notification_id
                for notification in notifications
            ]
        }

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to send notifications."
        )


    # --------------------------------------------------------
    # GET RECIPIENTS
    # --------------------------------------------------------

    if request.recipient_type == "ALL":

        students = (
            db.query(Student)
            .filter(
                Student.status == "Active"
            )
            .all()
        )

    elif request.recipient_type == "SELECTED":

        if not request.student_ids:

            raise HTTPException(
                status_code=400,
                detail="Please select at least one student."
            )

        selected_ids = list(
            dict.fromkeys(request.student_ids)
        )

        students = (
            db.query(Student)
            .filter(
                Student.student_id.in_(selected_ids),
                Student.status == "Active"
            )
            .all()
        )

        if len(students) != len(selected_ids):

            raise HTTPException(
                status_code=400,
                detail="Some selected students do not exist or are inactive."
            )

    else:

        raise HTTPException(
            status_code=400,
            detail="Invalid recipient type."
        )

    if not students:

        raise HTTPException(
            status_code=404,
            detail="No active students found."
        )

    # --------------------------------------------------------
    # CREATE NOTIFICATIONS
    # --------------------------------------------------------

    notifications = []

    try:

        for student in students:

            notification = Notification(
                student_id=student.student_id,
                title=title,
                message=message,
                notification_type=notification_type,
                is_read=False
            )

            db.add(notification)

            notifications.append(notification)

        db.commit()

        for notification in notifications:
            db.refresh(notification)

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to send notifications."
        )

    return {
        "message": "Notifications sent successfully.",
        "total_recipients": len(notifications),
        "notification_ids": [
            notification.notification_id
            for notification in notifications
        ]
    }


# ============================================================
# ADMIN - GET GROUPED NOTIFICATION HISTORY
# ============================================================

@router.get(
    "/admin/history",
    response_model=AdminNotificationBatchListResponse
)
def get_notification_history(
    search: str | None = Query(default=None),
    notification_type: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),

    current_admin=Depends(get_current_admin),

    db: Session = Depends(get_db)
):

    query = db.query(NotificationBatch)

    if search and search.strip():

        keyword = f"%{search.strip()}%"

        query = query.filter(
            or_(
                NotificationBatch.title.ilike(keyword),
                NotificationBatch.message.ilike(keyword)
            )
        )

    if notification_type and notification_type.strip():

        query = query.filter(
            NotificationBatch.notification_type
            == notification_type.strip()
        )

    total = query.count()

    batches = (
        query
        .order_by(NotificationBatch.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    batch_ids = [batch.batch_id for batch in batches]

    read_counts = {}

    if batch_ids:

        counts = (
            db.query(
                Notification.batch_id,
                func.sum(
                    func.if_(
                        Notification.is_read == True, 1, 0
                    )
                ).label("read_count")
            )
            .filter(
                Notification.batch_id.in_(batch_ids)
            )
            .group_by(Notification.batch_id)
            .all()
        )

        read_counts = {
            row.batch_id: int(row.read_count or 0)
            for row in counts
        }

    items = []

    for batch in batches:

        read_count = read_counts.get(batch.batch_id, 0)

        items.append({
            "batch_id": batch.batch_id,
            "title": batch.title,
            "message": batch.message,
            "notification_type": batch.notification_type,
            "recipient_type": batch.recipient_type,
            "total_recipients": batch.total_recipients,
            "read_count": read_count,
            "unread_count": batch.total_recipients - read_count,
            "created_at": batch.created_at
        })

    return {
        "total": total,
        "items": items,
        "skip": skip,
        "limit": limit
    }

# ============================================================
# ADMIN - DELETE NOTIFICATION BATCH
# ============================================================

@router.delete("/admin/history/{batch_id}")
def delete_notification_batch(
    batch_id: int,
    current_admin=Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    batch = (
        db.query(NotificationBatch)
        .filter(NotificationBatch.batch_id == batch_id)
        .first()
    )

    if not batch:
        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    try:
        # Delete all individual student notifications
        db.query(Notification).filter(
            Notification.batch_id == batch_id
        ).delete(synchronize_session=False)

        # Delete the announcement batch
        db.delete(batch)

        db.commit()

        return {
            "message": "Notification deleted successfully."
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to delete notification."
        )


# ============================================================
# ADMIN - GET RECIPIENTS OF A NOTIFICATION BATCH
# ============================================================

@router.get(
    "/admin/history/{batch_id}/recipients",
    response_model=AdminNotificationRecipientListResponse
)
def get_notification_batch_recipients(
    batch_id: int,

    search: str | None = Query(default=None),
    read_status: str | None = Query(default=None),

    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),

    current_admin=Depends(get_current_admin),

    db: Session = Depends(get_db)
):

    batch = (
        db.query(NotificationBatch)
        .filter(
            NotificationBatch.batch_id == batch_id
        )
        .first()
    )

    if not batch:

        raise HTTPException(
            status_code=404,
            detail="Notification batch not found."
        )

    query = (
        db.query(
            Notification.notification_id,
            Notification.student_id,
            Student.full_name.label("student_name"),
            Student.matric_no,
            Notification.is_read,
            Notification.created_at
        )
        .join(
            Student,
            Notification.student_id == Student.student_id
        )
        .filter(
            Notification.batch_id == batch_id
        )
    )

    if search and search.strip():

        keyword = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Student.full_name.ilike(keyword),
                Student.matric_no.ilike(keyword)
            )
        )

    if read_status == "READ":

        query = query.filter(
            Notification.is_read == True
        )

    elif read_status == "UNREAD":

        query = query.filter(
            Notification.is_read == False
        )

    elif read_status is not None:

        raise HTTPException(
            status_code=400,
            detail="Invalid read status. Use READ or UNREAD."
        )

    total = query.count()

    recipients = (
        query
        .order_by(Student.full_name.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    items = [
        {
            "notification_id": row.notification_id,
            "student_id": row.student_id,
            "student_name": row.student_name,
            "matric_no": row.matric_no,
            "is_read": row.is_read,
            "created_at": row.created_at
        }
        for row in recipients
    ]

    return {
        "total": total,
        "items": items,
        "skip": skip,
        "limit": limit
    }

