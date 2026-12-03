
from datetime import datetime

from sqlalchemy.orm import Session

from app.repositories.system_log_repository import (
    SystemLogRepository
)


class SystemLogService:

    @staticmethod
    def create_log(
        db: Session,
        action: str,
        category: str,
        description: str,
        status: str = "SUCCESS",
        actor_id: str = None,
        actor_name: str = None,
        actor_role: str = None,
        ip_address: str = None,
        details: dict = None
    ):

        log_data = {
            "actor_id": str(actor_id) if actor_id is not None else None,
            "actor_name": actor_name,
            "actor_role": actor_role,
            "action": action.upper(),
            "category": category.upper(),
            "description": description,
            "status": status.upper(),
            "ip_address": ip_address,
            "details": details,
            "created_at": datetime.utcnow()
        }

        return SystemLogRepository.create(db, log_data)

    @staticmethod
    def get_logs(
        db: Session,
        page: int = 1,
        page_size: int = 20,
        search: str = None,
        category: str = None,
        status: str = None,
        start_date: datetime = None,
        end_date: datetime = None
    ):

        return SystemLogRepository.get_logs(
            db=db,
            page=page,
            page_size=page_size,
            search=search,
            category=category,
            status=status,
            start_date=start_date,
            end_date=end_date
        )

    @staticmethod
    def get_summary(db: Session):

        return SystemLogRepository.get_summary(db)
