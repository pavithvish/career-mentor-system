from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from app.database.connection import Base


class NotificationBatch(Base):
    __tablename__ = "notification_batch"

    batch_id = Column(
        Integer,
        primary_key=True,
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

    recipient_type = Column(
        String(20),
        nullable=False
    )

    total_recipients = Column(
        Integer,
        nullable=False,
        default=0
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    notifications = relationship(
        "Notification",
        back_populates="batch"
    )