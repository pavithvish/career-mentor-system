
from datetime import datetime
from typing import Literal, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field
)


# ============================================================
# STUDENT - NOTIFICATION RESPONSE
# ============================================================

class NotificationResponse(BaseModel):

    notification_id: int
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


# ============================================================
# ADMIN - CREATE NOTIFICATION REQUEST
# ============================================================

class AdminNotificationCreate(BaseModel):

    title: str = Field(
        min_length=1,
        max_length=150
    )

    message: str = Field(
        min_length=1
    )

    notification_type: str = Field(
        default="ANNOUNCEMENT",
        max_length=50
    )

    recipient_type: Literal["ALL", "SELECTED"]

    student_ids: Optional[list[int]] = None


# ============================================================
# ADMIN - SEND NOTIFICATION RESPONSE
# ============================================================

class AdminNotificationSendResponse(BaseModel):

    message: str
    total_recipients: int
    notification_ids: list[int]


# ============================================================
# ADMIN - STUDENT LIST RESPONSE
# ============================================================

class AdminNotificationStudentResponse(BaseModel):

    student_id: int
    full_name: str
    matric_no: str
    email: str


# ============================================================
# ADMIN - NOTIFICATION BATCH HISTORY RESPONSE
# ============================================================

class AdminNotificationBatchResponse(BaseModel):

    batch_id: int
    title: str
    message: str
    notification_type: str
    recipient_type: str

    total_recipients: int
    read_count: int
    unread_count: int

    created_at: datetime


# ============================================================
# ADMIN - PAGINATED BATCH HISTORY
# ============================================================

class AdminNotificationBatchListResponse(BaseModel):

    total: int
    items: list[AdminNotificationBatchResponse]
    skip: int
    limit: int


# ============================================================
# ADMIN - BATCH RECIPIENT DETAILS
# ============================================================

class AdminNotificationRecipientResponse(BaseModel):

    notification_id: int
    student_id: int
    student_name: str
    matric_no: str

    is_read: bool
    created_at: datetime


# ============================================================
# ADMIN - PAGINATED RECIPIENT LIST
# ============================================================

class AdminNotificationRecipientListResponse(BaseModel):

    total: int
    items: list[AdminNotificationRecipientResponse]
    skip: int
    limit: int


# ============================================================
# ADMIN - LEGACY NOTIFICATION HISTORY RESPONSE
# ============================================================

class AdminNotificationHistoryResponse(BaseModel):

    notification_id: int
    student_id: int
    student_name: str
    matric_no: str

    title: str
    message: str
    notification_type: str

    is_read: bool
    created_at: datetime
