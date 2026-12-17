export interface User {
  id: number
  email: string
  full_name: string
  role: 'admin' | 'vendedor'
  is_active: boolean
}

export interface Category {
  id: number
  name: string
  description: string | null
}

export interface Product {
  id: number
  name: string
  description: string | null
  sku: string
  purchase_price: number
  price: number
  stock: number
  minimum_stock: number
  category_id: number | null
}

export interface SaleDetail {
  id: number
  product_id: number
  quantity: number
  unit_price: number
  subtotal: number
}

export interface Sale {
  id: number
  user_id: number
  total: number
  payment_method: 'efectivo' | 'tarjeta' | 'transferencia'
  created_at: string
  details: SaleDetail[]
}

export interface DashboardSummary {
  product_count: number
  low_stock_count: number
  sales_total: number
  sales_count: number
  sales_today_total: number
  sales_today_count: number
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegistrationInput extends LoginCredentials {
  full_name: string
}

export interface ProductInput {
  name: string
  description: string | null
  sku: string
  purchase_price: number
  price: number
  stock: number
  minimum_stock: number
  category_id: number | null
}

export interface SaleInput {
  payment_method: Sale['payment_method']
  items: Array<{
    product_id: number
    quantity: number
  }>
}
