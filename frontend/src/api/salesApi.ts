import { axiosClient } from './axiosClient'
import type { Sale, SaleInput } from '../types'

export async function getSales(): Promise<Sale[]> {
  const response = await axiosClient.get<Sale[]>('/sales')
  return response.data
}

export async function createSale(input: SaleInput): Promise<Sale> {
  const response = await axiosClient.post<Sale>('/sales', input)
  return response.data
}
