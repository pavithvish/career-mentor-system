from pydantic import BaseModel, ConfigDict
from typing import Optional


class SkillBase(BaseModel):
    skill_name: str


class SkillCreate(SkillBase):
    pass


class SkillUpdate(BaseModel):
    skill_name: Optional[str] = None


class SkillResponse(SkillBase):
    skill_id: int

    model_config = ConfigDict(from_attributes=True)