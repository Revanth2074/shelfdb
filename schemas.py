from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict

VALID_STATES = {"available", "borrowed"}


class BookIn(BaseModel):
    name: str = Field(..., min_length=1)
    writer: str = Field(..., min_length=1)
    category: Optional[str] = None
    availability: Optional[str] = Field(default="available")


class BookPatch(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    writer: Optional[str] = Field(default=None, min_length=1)
    category: Optional[str] = None
    availability: Optional[str] = None


class BookOut(BaseModel):
    vid: int
    name: str
    writer: str
    category: Optional[str]
    availability: str
    created_on: datetime

    model_config = ConfigDict(from_attributes=True)
