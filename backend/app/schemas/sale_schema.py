from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SaleDetailRead(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    subtotal: float

    model_config = ConfigDict(from_attributes=True)


class SaleRead(BaseModel):
    id: int
    user_id: int
    total: float
    payment_method: str
    created_at: datetime
    details: list[SaleDetailRead]

    model_config = ConfigDict(from_attributes=True)


class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


class SaleCreate(BaseModel):
    items: list[SaleItemCreate] = Field(min_length=1)
    payment_method: str = Field(
        default="efectivo", pattern="^(efectivo|tarjeta|transferencia)$"
    )
