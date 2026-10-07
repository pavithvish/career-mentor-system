from typing import Optional

from pydantic import BaseModel, ConfigDict


class ProfileCompetencyMappingBase(BaseModel):

    keyword: str
    competency_id: int
    source_type: str
    weight: float = 1.00
    status: str = "Active"


class ProfileCompetencyMappingCreate(
    ProfileCompetencyMappingBase
):
    pass


class ProfileCompetencyMappingUpdate(BaseModel):

    keyword: Optional[str] = None
    competency_id: Optional[int] = None
    source_type: Optional[str] = None
    weight: Optional[float] = None
    status: Optional[str] = None


class ProfileCompetencyMappingResponse(
    ProfileCompetencyMappingBase
):

    mapping_id: int

    model_config = ConfigDict(
        from_attributes=True
    )