import { useEffect, useState } from 'react'
import { getProducts, type ProductFilters } from '../api/productsApi'
import type { Product } from '../types'

interface UseProductsResult {
  products: Product[]
  loading: boolean
  error: Error | null
}

const EMPTY_FILTERS: ProductFilters = {}

export function useProducts(
  filters: ProductFilters = EMPTY_FILTERS,
  refreshKey = 0,
): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let active = true

    getProducts(filters)
      .then((result) => {
        if (active) setProducts(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause
              : new Error('No se pudieron cargar los productos'),
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [filters, refreshKey])

  return { products, loading, error }
}
