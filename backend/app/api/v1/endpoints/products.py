from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.database import get_db
from app.models.product import Product
from app.schemas.product_schema import ProductCreate, ProductRead, ProductUpdate

router = APIRouter()


@router.get("", dependencies=[Depends(get_current_user)])
def list_products(
    q: str | None = Query(default=None, min_length=1),
    category_id: int | None = Query(default=None, gt=0),
    low_stock: bool = False,
    db: Session = Depends(get_db),
) -> list[ProductRead]:
    statement = select(Product).order_by(Product.name)
    if q:
        statement = statement.where(
            Product.name.ilike(f"%{q}%") | Product.sku.ilike(f"%{q}%")
        )
    if category_id is not None:
        statement = statement.where(Product.category_id == category_id)
    if low_stock:
        statement = statement.where(Product.stock <= Product.minimum_stock)
    return [
        ProductRead.model_validate(product)
        for product in db.scalars(statement).all()
    ]


@router.post(
    "",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
) -> Product:
    product = Product(**payload.model_dump())
    db.add(product)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un producto con ese SKU o la categoría no es válida",
        ) from exc
    db.refresh(product)
    return product


@router.put(
    "/{product_id}",
    response_model=ProductRead,
    dependencies=[Depends(require_admin)],
)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
) -> Product:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El SKU ya está asignado o la categoría no es válida",
        ) from exc
    db.refresh(product)
    return product


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
) -> Response:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    db.delete(product)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se puede eliminar un producto asociado a una venta",
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
