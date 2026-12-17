from decimal import Decimal
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ProductRead(BaseModel):
    id: int
    name: str
    description: str | None
    sku: str
    purchase_price: float
    price: float
    stock: int
    minimum_stock: int
    category_id: int | None

    model_config = ConfigDict(from_attributes=True)


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = None
    sku: str = Field(min_length=1, max_length=80)
    purchase_price: Decimal = Field(default=Decimal("0.00"), ge=0)
    price: Decimal = Field(ge=0)
    stock: int = Field(default=0, ge=0)
    minimum_stock: int = Field(default=0, ge=0)
    category_id: int | None = None


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    sku: str | None = Field(default=None, min_length=1, max_length=80)
    purchase_price: Decimal | None = Field(default=None, ge=0)
    price: Decimal | None = Field(default=None, ge=0)
    stock: int | None = Field(default=None, ge=0)
    minimum_stock: int | None = Field(default=None, ge=0)
    category_id: int | None = None

    @model_validator(mode="after")
    def reject_null_non_nullable_fields(self) -> Self:
        non_nullable_fields = {
            "name",
            "sku",
            "purchase_price",
            "price",
            "stock",
            "minimum_stock",
        }
        for field in non_nullable_fields & self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} no puede ser null")
        return self
