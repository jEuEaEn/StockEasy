import { Badge } from 'react-bootstrap'
import type { Product } from '../../types'

interface StockBadgeProps {
  product: Pick<Product, 'stock' | 'minimum_stock'>
}

export function StockBadge({ product }: StockBadgeProps) {
  const isLowStock = product.stock <= product.minimum_stock
  return (
    <Badge bg={isLowStock ? 'danger' : 'success'}>
      {isLowStock ? 'Stock bajo' : 'Disponible'}: {product.stock}
    </Badge>
  )
}
