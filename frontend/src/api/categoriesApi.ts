import { axiosClient } from './axiosClient'
import type { Category } from '../types'

export async function getCategories(): Promise<Category[]> {
  const response = await axiosClient.get<Category[]>('/categories')
  return response.data
}

export async function createCategory(input: {
  name: string
  description: string | null
}): Promise<Category> {
  const response = await axiosClient.post<Category>('/categories', input)
  return response.data
}
