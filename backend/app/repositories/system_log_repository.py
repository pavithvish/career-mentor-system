
from datetime import datetime

from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from app.models.system_log import SystemLog


class SystemLogRepository:

    @staticmethod
    def create(db: Session, log_data: dict):
        log = SystemLog(**log_data)

        db.add(log)
        db.commit()
        db.refresh(log)

        return log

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

        query = db.query(SystemLog)

        if search:
            keyword = f"%{search}%"

            query = query.filter(
                or_(
                    SystemLog.actor_name.ilike(keyword),
                    SystemLog.actor_id.ilike(keyword),
                    SystemLog.action.ilike(keyword),
                    SystemLog.description.ilike(keyword),
                    SystemLog.category.ilike(keyword)
                )
            )

        if category:
            query = query.filter(
                SystemLog.category == category
            )

        if status:
            query = query.filter(
                SystemLog.status == status
            )

        if start_date:
            query = query.filter(
                SystemLog.created_at >= start_date
            )

        if end_date:
            query = query.filter(
                SystemLog.created_at <= end_date
            )

        total = query.count()

        items = (
            query
            .order_by(
                SystemLog.created_at.desc(),
                SystemLog.log_id.desc()
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        return total, items

    @staticmethod
    def get_summary(db: Session):

        total = db.query(
            func.count(SystemLog.log_id)
        ).scalar() or 0

        successful = db.query(
            func.count(SystemLog.log_id)
        ).filter(
            SystemLog.status == "SUCCESS"
        ).scalar() or 0

        warnings = db.query(
            func.count(SystemLog.log_id)
        ).filter(
            SystemLog.status == "WARNING"
        ).scalar() or 0

        failed = db.query(
            func.count(SystemLog.log_id)
        ).filter(
            SystemLog.status == "FAILED"
        ).scalar() or 0

        return {
            "total_logs": total,
            "successful_logs": successful,
            "warning_logs": warnings,
            "failed_logs": failed
        }
