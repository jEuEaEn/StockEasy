from datetime import datetime
from io import BytesIO

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, require_admin
from app.core.database import get_db
from app.models.product import Product
from app.models.sale import Sale, SaleDetail
from app.services.report_service import get_dashboard_summary

router = APIRouter()


@router.get("/summary", dependencies=[Depends(get_current_user)])
def get_summary(
    db: Session = Depends(get_db),
) -> dict[str, int | float]:
    return get_dashboard_summary(db)


@router.get("/export", dependencies=[Depends(require_admin)])
def export_inventory(
    db: Session = Depends(get_db),
) -> StreamingResponse:
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = "Inventario"
    worksheet.append(
        [
            "SKU",
            "Producto",
            "Precio de compra",
            "Precio de venta",
            "Existencias",
            "Stock mínimo",
        ]
    )
    products = db.query(Product).order_by(Product.name).all()
    for product in products:
        worksheet.append(
            [
                product.sku,
                product.name,
                float(product.purchase_price),
                float(product.price),
                product.stock,
                product.minimum_stock,
            ]
        )

    sales_sheet = workbook.create_sheet("Ventas")
    sales_sheet.append(
        [
            "Venta",
            "Fecha",
            "Usuario",
            "Método de pago",
            "SKU",
            "Producto",
            "Cantidad",
            "Precio unitario",
            "Subtotal",
            "Total venta",
        ]
    )
    sales = db.scalars(
        select(Sale)
        .options(
            selectinload(Sale.user),
            selectinload(Sale.details).selectinload(SaleDetail.product),
        )
        .order_by(Sale.created_at.desc())
    ).all()
    for sale in sales:
        for detail in sale.details:
            sales_sheet.append(
                [
                    sale.id,
                    sale.created_at.replace(tzinfo=None),
                    sale.user.email,
                    sale.payment_method,
                    detail.product.sku,
                    detail.product.name,
                    detail.quantity,
                    float(detail.unit_price),
                    float(detail.subtotal),
                    float(sale.total),
                ]
            )

    output = BytesIO()
    workbook.save(output)
    output.seek(0)
    filename = f"inventario-{datetime.now():%Y%m%d-%H%M%S}.xlsx"
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
