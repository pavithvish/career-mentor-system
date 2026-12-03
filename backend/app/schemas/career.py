
from pydantic import BaseModel, ConfigDict
from typing import Optional


class CareerBase(BaseModel):
    career_name: str
    career_type: str
    description: Optional[str] = None
    onet_code: Optional[str] = None


class CareerCreate(CareerBase):
    pass


class CareerUpdate(BaseModel):
    career_name: Optional[str] = None
    career_type: Optional[str] = None
    description: Optional[str] = None
    onet_code: Optional[str] = None


class CareerResponse(CareerBase):
    career_id: int

    model_config = ConfigDict(from_attributes=True)
