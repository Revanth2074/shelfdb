import os
from datetime import datetime, timedelta
from typing import List
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

import database
import models
import schemas

models.Registry.metadata.create_all(bind=database.engine)

app = FastAPI(
    title="Shelf Manager",
    description="Book inventory tracker built with FastAPI and SQLAlchemy",
    version="1.0.0",
)

_STATIC = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(_STATIC, exist_ok=True)
app.mount("/static", StaticFiles(directory=_STATIC), name="static")

_SEED_DATA = [
    ("Sapiens: A Brief History of Humankind", "Yuval Noah Harari",    "History",       "available",  180),
    ("Atomic Habits",                          "James Clear",           "Self-Help",     "borrowed",   150),
    ("The Pragmatic Programmer",               "David Thomas",          "Technology",    "available",  120),
    ("Clean Code",                             "Robert C. Martin",      "Technology",    "available",   95),
    ("Dune",                                   "Frank Herbert",         "Sci-Fi",        "borrowed",   200),
    ("1984",                                   "George Orwell",         "Dystopian",     "available",  210),
    ("The Alchemist",                          "Paulo Coelho",          "Fiction",       "available",  160),
    ("Thinking, Fast and Slow",                "Daniel Kahneman",       "Psychology",    "borrowed",   140),
    ("Deep Work",                              "Cal Newport",           "Productivity",  "available",   75),
    ("The Great Gatsby",                       "F. Scott Fitzgerald",   "Classic",       "borrowed",   300),
    ("To Kill a Mockingbird",                  "Harper Lee",            "Classic",       "available",  265),
    ("Educated",                               "Tara Westover",         "Memoir",        "available",   55),
    ("The Hitchhiker's Guide to the Galaxy",   "Douglas Adams",         "Sci-Fi",        "borrowed",   190),
    ("Brave New World",                        "Aldous Huxley",         "Dystopian",     "available",  220),
    ("Design Patterns",                        "Gang of Four",          "Technology",    "available",   85),
]


def _seed(session: Session):
    if session.query(models.Volume).count() > 0:
        return
    base = datetime.utcnow()
    for i, (name, writer, category, availability, days_ago) in enumerate(_SEED_DATA):
        session.add(models.Volume(
            name=name,
            writer=writer,
            category=category,
            availability=availability,
            created_on=base - timedelta(days=days_ago),
        ))
    session.commit()


@app.on_event("startup")
def on_startup():
    with database.DBSession() as s:
        _seed(s)


def _lookup(vid: int, session: Session) -> models.Volume:
    entry = session.query(models.Volume).filter(models.Volume.vid == vid).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No entry found for ID {vid}")
    return entry


@app.get("/", include_in_schema=False)
def serve_ui():
    fp = os.path.join(_STATIC, "index.html")
    return FileResponse(fp) if os.path.exists(fp) else {"msg": "UI not available"}


@app.post("/books", response_model=schemas.BookOut, status_code=status.HTTP_201_CREATED)
def add_entry(payload: schemas.BookIn, session: Session = Depends(database.open_session)):
    state = payload.availability if payload.availability in schemas.VALID_STATES else "available"
    row = models.Volume(
        name=payload.name.strip(),
        writer=payload.writer.strip(),
        category=payload.category.strip() if payload.category else None,
        availability=state,
    )
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


@app.get("/books", response_model=List[schemas.BookOut])
def list_entries(session: Session = Depends(database.open_session)):
    return session.query(models.Volume).order_by(models.Volume.vid.desc()).all()


@app.get("/books/{vid}", response_model=schemas.BookOut)
def get_entry(vid: int, session: Session = Depends(database.open_session)):
    return _lookup(vid, session)


@app.put("/books/{vid}", response_model=schemas.BookOut)
def modify_entry(vid: int, patch: schemas.BookPatch, session: Session = Depends(database.open_session)):
    row = _lookup(vid, session)
    changes = patch.model_dump(exclude_unset=True)
    for field, val in changes.items():
        if val is not None:
            setattr(row, field, val.strip() if isinstance(val, str) else val)
    session.commit()
    session.refresh(row)
    return row


@app.delete("/books/{vid}")
def remove_entry(vid: int, session: Session = Depends(database.open_session)):
    row = _lookup(vid, session)
    title = row.name
    session.delete(row)
    session.commit()
    return {"msg": f"'{title}' removed", "vid": vid}
