from typing import Optional

from pydantic import BaseModel, ConfigDict


class CompetencyMappingBase(BaseModel):

    question_id: int
    competency_id: int
    marks: int


class CompetencyMappingCreate(
    CompetencyMappingBase
):
    pass


class CompetencyMappingUpdate(BaseModel):

    question_id: Optional[int] = None
    competency_id: Optional[int] = None
    marks: Optional[int] = None


class CompetencyMappingResponse(
    CompetencyMappingBase
):

    mapping_id: int

    model_config = ConfigDict(
        from_attributes=True
    )