from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session

from app.core.config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(settings.database_url, pool_pre_ping=True)


def get_engine() -> Engine:
    return engine


def get_db() -> Generator[Session, None, None]:
    with Session(get_engine()) as session:
        yield session
