from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_engine
from app.core.security import hash_password
from app.models.user import User


def seed_admin() -> None:
    email = settings.admin_email
    password = settings.admin_password
    if not email or not password:
        raise RuntimeError("Define ADMIN_EMAIL y ADMIN_PASSWORD para crear el admin")

    with Session(get_engine()) as session, session.begin():
        existing_user = session.scalar(select(User.id).where(User.email == email))
        if existing_user is not None:
            print(f"El usuario {email} ya existe; no se realizaron cambios.")
            return
        session.add(
            User(
                email=email,
                full_name="Administrador",
                hashed_password=hash_password(password),
                role="admin",
            )
        )
    print(f"Usuario administrador {email} creado.")


if __name__ == "__main__":
    seed_admin()
