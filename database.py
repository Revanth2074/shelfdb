import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Read DB connection string from environment variable (Azure SQL / PostgreSQL) or fallback to local SQLite
DB_URI = os.getenv("DATABASE_URL") or os.getenv("DB_URI") or "sqlite:///./catalog.db"

# Replace legacy postgres:// prefix if provided by legacy hosting providers
if DB_URI.startswith("postgres://"):
    DB_URI = DB_URI.replace("postgres://", "postgresql://", 1)

# Pass SQLite specific connect_args only when running on SQLite
connect_args = {}
if DB_URI.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(DB_URI, connect_args=connect_args)
DBSession = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Registry = declarative_base()


def open_session():
    session = DBSession()
    try:
        yield session
    finally:
        session.close()

