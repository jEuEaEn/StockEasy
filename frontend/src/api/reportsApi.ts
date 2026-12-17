import { axiosClient } from './axiosClient'
import type { DashboardSummary } from '../types'

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response =
    await axiosClient.get<DashboardSummary>('/reports/summary')
  return response.data
}

export async function downloadInventoryReport(): Promise<Blob> {
  const response = await axiosClient.get<Blob>('/reports/export', {
    responseType: 'blob',
  })
  return response.data
}
