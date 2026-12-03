
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

from app.database.connection import Base


class Notification(Base):
    __tablename__ = "notification"

    notification_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey("student.student_id"),
        nullable=False,
        index=True
    )

    batch_id = Column(
        Integer,
        ForeignKey("notification_batch.batch_id"),
        nullable=True,
        index=True
    )

    title = Column(
        String(150),
        nullable=False
    )

    message = Column(
        Text,
        nullable=False
    )

    notification_type = Column(
        String(50),
        nullable=False
    )

    is_read = Column(
        Boolean,
        default=False,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    # ============================================================
    # RELATIONSHIPS
    # ============================================================

    student = relationship(
        "Student",
        back_populates="notifications"
    )

    batch = relationship(
        "NotificationBatch",
        back_populates="notifications"
    )
