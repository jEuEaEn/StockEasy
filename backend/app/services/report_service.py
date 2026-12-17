from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.sale import Sale


def get_dashboard_summary(db: Session) -> dict[str, int | float]:
    product_count = db.scalar(select(func.count()).select_from(Product)) or 0
    low_stock_count = db.scalar(
        select(func.count()).select_from(Product).where(
            Product.stock <= Product.minimum_stock
        )
    ) or 0
    sales_total = db.scalar(select(func.coalesce(func.sum(Sale.total), 0))) or 0
    sales_count = db.scalar(select(func.count()).select_from(Sale)) or 0
    today_total = db.scalar(
        select(func.coalesce(func.sum(Sale.total), 0)).where(
            func.date(Sale.created_at) == date.today()
        )
    ) or 0
    today_count = db.scalar(
        select(func.count()).select_from(Sale).where(
            func.date(Sale.created_at) == date.today()
        )
    ) or 0
    return {
        "product_count": int(product_count),
        "low_stock_count": int(low_stock_count),
        "sales_total": float(sales_total),
        "sales_count": int(sales_count),
        "sales_today_total": float(today_total),
        "sales_today_count": int(today_count),
    }
