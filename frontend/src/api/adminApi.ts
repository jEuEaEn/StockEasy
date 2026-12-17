import { axiosClient } from './axiosClient'

export type DatabaseRow = Record<string, string | number | boolean | null>

export interface DatabaseSnapshot {
  users: DatabaseRow[]
  categories: DatabaseRow[]
  products: DatabaseRow[]
  sales: DatabaseRow[]
  sale_details: DatabaseRow[]
}

export type AppRole = 'admin' | 'vendedor'

export async function getDatabaseSnapshot(): Promise<DatabaseSnapshot> {
  const response =
    await axiosClient.get<DatabaseSnapshot>('/admin/database')
  return response.data
}

export async function updateUserRole(
  userId: number,
  role: AppRole,
): Promise<DatabaseRow> {
  const response = await axiosClient.patch<DatabaseRow>(
    `/admin/users/${userId}/role`,
    { role },
  )
  return response.data
}
