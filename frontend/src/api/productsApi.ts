import { axiosClient } from './axiosClient'
import type { Product, ProductInput } from '../types'

export interface ProductFilters {
  q?: string
  category_id?: number
  low_stock?: boolean
}

export async function getProducts(
  filters: ProductFilters = {},
): Promise<Product[]> {
  const response = await axiosClient.get<Product[]>('/products', {
    params: filters,
  })
  return response.data
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const response = await axiosClient.post<Product>('/products', input)
  return response.data
}

export async function updateProduct(
  id: number,
  input: Partial<ProductInput>,
): Promise<Product> {
  const response = await axiosClient.put<Product>(`/products/${id}`, input)
  return response.data
}

export async function deleteProduct(id: number): Promise<void> {
  await axiosClient.delete(`/products/${id}`)
}
