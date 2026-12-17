CREATE DATABASE IF NOT EXISTS stockfacil_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stockfacil_db;

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  hashed_password VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'vendedor',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS categories (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description TEXT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
);

CREATE TABLE IF NOT EXISTS products (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  sku VARCHAR(80) NOT NULL,
  purchase_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  price DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  minimum_stock INT NOT NULL DEFAULT 0,
  category_id INT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku),
  KEY ix_products_name (name),
  KEY ix_products_category_id (category_id),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_products_prices_nonnegative
    CHECK (purchase_price >= 0 AND price >= 0),
  CONSTRAINT ck_products_stock_nonnegative
    CHECK (stock >= 0 AND minimum_stock >= 0)
);

CREATE TABLE IF NOT EXISTS sales (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(30) NOT NULL DEFAULT 'efectivo',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_sales_user_id (user_id),
  KEY ix_sales_created_at (created_at),
  CONSTRAINT fk_sales_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_sales_payment_method
    CHECK (payment_method IN ('efectivo', 'tarjeta', 'transferencia')),
  CONSTRAINT ck_sales_total_nonnegative CHECK (total >= 0)
);

CREATE TABLE IF NOT EXISTS sale_details (
  id INT NOT NULL AUTO_INCREMENT,
  sale_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (id),
  KEY ix_sale_details_sale_id (sale_id),
  KEY ix_sale_details_product_id (product_id),
  CONSTRAINT fk_sale_details_sale
    FOREIGN KEY (sale_id) REFERENCES sales (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_sale_details_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_sale_details_quantity CHECK (quantity > 0),
  CONSTRAINT ck_sale_details_amounts CHECK (unit_price >= 0 AND subtotal >= 0)
);