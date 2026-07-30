from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime
from database import Registry


class Volume(Registry):
    __tablename__ = "volumes"

    vid = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False, index=True)
    writer = Column(String, nullable=False)
    category = Column(String, nullable=True)
    availability = Column(String, nullable=False, default="available")
    created_on = Column(DateTime, nullable=False, default=datetime.utcnow)
