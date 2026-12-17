from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.product import Product
from app.models.sale import Sale, SaleDetail
from app.models.user import User
from app.schemas.sale_schema import SaleCreate, SaleRead

router = APIRouter()


@router.get("")
def list_sales(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SaleRead]:
    statement = select(Sale).options(selectinload(Sale.details)).order_by(
        Sale.created_at.desc()
    )
    if current_user.role != "admin":
        statement = statement.where(Sale.user_id == current_user.id)
    return [
        SaleRead.model_validate(sale)
        for sale in db.scalars(statement).all()
    ]


@router.post("", response_model=SaleRead, status_code=status.HTTP_201_CREATED)
def create_sale(
    payload: SaleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Sale:
    quantities: dict[int, int] = {}
    for item in payload.items:
        quantities[item.product_id] = (
            quantities.get(item.product_id, 0) + item.quantity
        )

    try:
        products = {
            product.id: product
            for product in db.scalars(
                select(Product)
                .where(Product.id.in_(quantities))
                .order_by(Product.id)
                .with_for_update()
            ).all()
        }
        missing_ids = set(quantities) - products.keys()
        if missing_ids:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Productos no encontrados: {sorted(missing_ids)}",
            )

        sale_details: list[SaleDetail] = []
        total = Decimal("0.00")
        for product_id, quantity in quantities.items():
            product = products[product_id]
            if product.stock < quantity:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Stock insuficiente para {product.name}",
                )
            unit_price = Decimal(str(product.price))
            subtotal = unit_price * quantity
            product.stock -= quantity
            sale_details.append(
                SaleDetail(
                    product=product,
                    quantity=quantity,
                    unit_price=unit_price,
                    subtotal=subtotal,
                )
            )
            total += subtotal

        sale = Sale(
            user_id=current_user.id,
            total=total,
            payment_method=payload.payment_method,
            details=sale_details,
        )
        db.add(sale)
        db.commit()
        db.refresh(sale)
        return sale
    except HTTPException:
        db.rollback()
        raise
    except SQLAlchemyError:
        db.rollback()
        raise
