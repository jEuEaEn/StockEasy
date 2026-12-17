from collections.abc import Generator
from decimal import Decimal
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.api.deps import get_current_user
from app.core.database import Base, get_db
from app.main import app
from app.models import Product, Sale, SaleDetail, User
from app.core.security import decode_access_token, hash_password


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        user = User(
            email="seller@example.com",
            full_name="Test Seller",
            hashed_password=hash_password("test-password"),
            role="vendedor",
        )
        product = Product(
            name="Sample product",
            sku="SAMPLE-1",
            purchase_price=Decimal("3.00"),
            price=Decimal("5.00"),
            stock=5,
            minimum_stock=1,
        )
        session.add_all([user, product])
        session.commit()
        session.refresh(user)

    def override_db() -> Generator[Session, None, None]:
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_current_user] = lambda: user
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def test_sale_commits_total_and_stock_decrement(client: TestClient) -> None:
    response = client.post(
        "/api/v1/sales",
        json={
            "payment_method": "efectivo",
            "items": [{"product_id": 1, "quantity": 2}],
        },
    )

    assert response.status_code == 201
    result = response.json()
    assert result["total"] == 10.0
    assert result["details"][0]["subtotal"] == 10.0

    db_dependency = app.dependency_overrides[get_db]
    session_generator = db_dependency()
    session = next(session_generator)
    product = session.scalar(select(Product).where(Product.sku == "SAMPLE-1"))
    assert product is not None
    assert product.stock == 3
    assert session.scalar(select(Sale).where(Sale.id == result["id"])) is not None
    session_generator.close()


def test_insufficient_stock_does_not_create_sale_or_change_stock(
    client: TestClient,
) -> None:
    response = client.post(
        "/api/v1/sales",
        json={
            "payment_method": "tarjeta",
            "items": [{"product_id": 1, "quantity": 6}],
        },
    )

    assert response.status_code == 409
    assert "Stock insuficiente" in response.json()["detail"]

    db_dependency = app.dependency_overrides[get_db]
    session_generator = db_dependency()
    session = next(session_generator)
    product = session.scalar(select(Product).where(Product.sku == "SAMPLE-1"))
    assert product is not None
    assert product.stock == 5
    assert session.scalar(select(Sale)) is None
    assert session.scalar(select(SaleDetail)) is None
    session_generator.close()


def test_login_returns_bearer_token_for_valid_credentials(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.core.config import settings

    monkeypatch.setattr(settings, "secret_key", "test-only-signing-key")
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "seller@example.com", "password": "test-password"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["role"] == "vendedor"
    assert decode_access_token(data["access_token"]) == "1"


def test_registration_creates_vendedor_and_rejects_duplicate_email(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.core.config import settings

    monkeypatch.setattr(settings, "secret_key", "test-only-signing-key")
    payload: dict[str, str] = {
        "email": "new.seller@example.com",
        "full_name": " New Seller ",
        "password": "a-strong-password",
    }

    role_escalation = client.post(
        "/api/v1/auth/register", json={**payload, "role": "admin"}
    )
    assert role_escalation.status_code == 422

    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 201
    result = response.json()
    assert result["user"]["email"] == "new.seller@example.com"
    assert result["user"]["full_name"] == "New Seller"
    assert result["user"]["role"] == "vendedor"
    assert decode_access_token(result["access_token"]) == str(result["user"]["id"])

    duplicate = client.post("/api/v1/auth/register", json=payload)
    assert duplicate.status_code == 409


def test_registration_rejects_short_password_and_blank_name(
    client: TestClient,
) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new.seller@example.com",
            "full_name": "  ",
            "password": "short",
        },
    )

    assert response.status_code == 422


def test_product_listing_is_authenticated_and_creation_is_admin_only(
    client: TestClient,
) -> None:
    response = client.get("/api/v1/products", params={"q": "Sample"})

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["purchase_price"] == 3.0

    create_response = client.post(
        "/api/v1/products",
        json={
            "name": "Another product",
            "sku": "SAMPLE-2",
            "purchase_price": 2,
            "price": 4,
            "stock": 10,
            "minimum_stock": 2,
        },
    )
    assert create_response.status_code == 403


def test_admin_can_export_inventory_and_sales(client: TestClient) -> None:
    original_user_dependency = app.dependency_overrides[get_current_user]
    admin = User(
        id=99,
        email="admin@example.com",
        full_name="Test Admin",
        hashed_password="not-used-by-this-test",
        role="admin",
    )
    app.dependency_overrides[get_current_user] = lambda: admin
    try:
        response = client.get("/api/v1/reports/export")
    finally:
        app.dependency_overrides[get_current_user] = original_user_dependency

    assert response.status_code == 200
    workbook = load_workbook(BytesIO(response.content), read_only=True)
    assert workbook.sheetnames == ["Inventario", "Ventas"]
    assert workbook["Inventario"].max_row == 2
    assert workbook["Ventas"].max_row == 1


def test_admin_database_snapshot_and_role_management(client: TestClient) -> None:
    seller = app.dependency_overrides[get_current_user]()
    response = client.get("/api/v1/admin/database")
    assert response.status_code == 403

    admin = User(
        id=99,
        email="admin@example.com",
        full_name="Test Admin",
        hashed_password="not-used-by-this-test",
        role="admin",
    )
    app.dependency_overrides[get_current_user] = lambda: admin
    try:
        snapshot = client.get("/api/v1/admin/database")
        assert snapshot.status_code == 200
        data = snapshot.json()
        assert set(data) == {
            "users",
            "categories",
            "products",
            "sales",
            "sale_details",
        }
        assert all("hashed_password" not in row for row in data["users"])

        role_change = client.patch(
            f"/api/v1/admin/users/{seller.id}/role",
            json={"role": "admin"},
        )
        assert role_change.status_code == 200
        assert role_change.json()["role"] == "admin"
    finally:
        app.dependency_overrides[get_current_user] = lambda: seller


def test_categories_can_be_listed_and_created_by_admin(client: TestClient) -> None:
    seller = app.dependency_overrides[get_current_user]()
    listed = client.get("/api/v1/categories")
    assert listed.status_code == 200

    admin = User(
        id=99,
        email="admin@example.com",
        full_name="Test Admin",
        hashed_password="not-used-by-this-test",
        role="admin",
    )
    app.dependency_overrides[get_current_user] = lambda: admin
    try:
        created = client.post(
            "/api/v1/categories",
            json={"name": "Electrónica", "description": "Dispositivos"},
        )
        assert created.status_code == 201
        category_id = created.json()["id"]

        product = client.post(
            "/api/v1/products",
            json={
                "name": "Laptop",
                "sku": "LAPTOP-1",
                "purchase_price": 100,
                "price": 150,
                "stock": 5,
                "minimum_stock": 1,
                "category_id": category_id,
            },
        )
        assert product.status_code == 201
        assert product.json()["category_id"] == category_id

        filtered = client.get(
            "/api/v1/products",
            params={"category_id": category_id},
        )
        assert filtered.status_code == 200
        assert any(item["sku"] == "LAPTOP-1" for item in filtered.json())
    finally:
        app.dependency_overrides[get_current_user] = lambda: seller
