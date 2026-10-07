from typing import Optional

from pydantic import BaseModel, ConfigDict


class CompetencyBase(BaseModel):

    competency_name: str
    category: str
    description: Optional[str] = None


class CompetencyCreate(CompetencyBase):
    pass


class CompetencyUpdate(BaseModel):

    competency_name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None


class CompetencyResponse(CompetencyBase):

    competency_id: int

    model_config = ConfigDict(
        from_attributes=True
    )