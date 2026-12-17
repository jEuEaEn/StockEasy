from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models.product import Product


def get_low_stock_products(db: Session) -> list[Product]:
    statement = (
        select(Product)
        .where(Product.stock <= Product.minimum_stock)
        .order_by(Product.name)
    )
    return list(db.scalars(statement).all())
