
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    JSON,
    Index
)

from app.database.connection import Base


class SystemLog(Base):
    __tablename__ = "system_logs"

    log_id = Column(
        Integer,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    actor_id = Column(String(100), nullable=True, index=True)
    actor_name = Column(String(150), nullable=True)
    actor_role = Column(String(50), nullable=True)

    action = Column(String(100), nullable=False, index=True)
    category = Column(String(50), nullable=False, index=True)
    description = Column(Text, nullable=False)

    status = Column(
        String(30),
        nullable=False,
        default="SUCCESS",
        index=True
    )

    ip_address = Column(String(45), nullable=True)

    details = Column(JSON, nullable=True)

    created_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        index=True
    )

    __table_args__ = (
        Index(
            "ix_system_logs_created_id",
            "created_at",
            "log_id"
        ),
    )
