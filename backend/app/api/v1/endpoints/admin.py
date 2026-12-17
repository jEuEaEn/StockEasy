from datetime import datetime
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.models.sale import Sale, SaleDetail
from app.models.user import User

router = APIRouter()


class RoleUpdate(BaseModel):
    role: Literal["admin", "vendedor"]


def json_value(value: object) -> object:
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def serialize_row(row: object, excluded: set[str] | None = None) -> dict[str, object]:
    excluded = excluded or set()
    return {
        column.key: json_value(getattr(row, column.key))
        for column in row.__table__.columns
        if column.key not in excluded
    }


@router.get("/database")
def database_snapshot(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, list[dict[str, object]]]:
    return {
        "users": [
            serialize_row(user, {"hashed_password"})
            for user in db.scalars(select(User).order_by(User.id)).all()
        ],
        "categories": [
            serialize_row(category)
            for category in db.scalars(select(Category).order_by(Category.id)).all()
        ],
        "products": [
            serialize_row(product)
            for product in db.scalars(select(Product).order_by(Product.id)).all()
        ],
        "sales": [
            serialize_row(sale)
            for sale in db.scalars(select(Sale).order_by(Sale.id)).all()
        ],
        "sale_details": [
            serialize_row(detail)
            for detail in db.scalars(select(SaleDetail).order_by(SaleDetail.id)).all()
        ],
    }


@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    payload: RoleUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado",
        )

    if user.id == admin.id and payload.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes retirar tu propio permiso de administrador",
        )

    if user.role == "admin" and payload.role == "vendedor":
        admin_count = db.scalar(
            select(func.count(User.id)).where(
                User.role == "admin",
                User.is_active.is_(True),
            )
        )
        if admin_count is not None and admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe existir al menos un administrador activo",
            )

    user.role = payload.role
    db.commit()
    db.refresh(user)
    return serialize_row(user, {"hashed_password"})
