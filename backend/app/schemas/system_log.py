
from datetime import datetime
from typing import Optional, Any

from pydantic import BaseModel, ConfigDict


class SystemLogResponse(BaseModel):
    log_id: int

    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    actor_role: Optional[str] = None

    action: str
    category: str
    description: str
    status: str

    ip_address: Optional[str] = None
    details: Optional[dict[str, Any]] = None

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SystemLogListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[SystemLogResponse]


class SystemLogSummary(BaseModel):
    total_logs: int
    successful_logs: int
    warning_logs: int
    failed_logs: int
