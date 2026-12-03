from pydantic import BaseModel, Field


class AdminProfileUpdate(BaseModel):
    admin_name: str = Field(
        min_length=2,
        max_length=100
    )


class AdminPasswordUpdate(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)
    confirm_password: str