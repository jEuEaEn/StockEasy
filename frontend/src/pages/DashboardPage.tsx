import { useEffect, useState } from 'react'
import { Alert, Spinner, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { getProducts } from '../api/productsApi'
import { getDashboardSummary } from '../api/reportsApi'
import { getSales } from '../api/salesApi'
import { useAuth } from '../hooks/useAuth'
import type { DashboardSummary, Product, Sale } from '../types'
import { formatCurrency, formatDate } from '../utils/formatters'

export function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    Promise.all([getDashboardSummary(), getProducts(), getSales()])
      .then(([summaryResult, productsResult, salesResult]) => {
        if (!active) return
        setSummary(summaryResult)
        setProducts(productsResult)
        setSales(salesResult)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : 'No se pudieron cargar los datos del dashboard.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const lowStockProducts = products
    .filter((product) => product.stock <= product.minimum_stock)
    .slice(0, 5)
  const recentSales = sales.slice(0, 5)

  return (
    <section className="page-container dashboard-page">
      <header className="dashboard-hero">
        <div>
          <p className="dashboard-eyebrow">Centro de operaciones</p>
          <h1>Hola, {user?.full_name ?? 'usuario'}</h1>
          <p>
            Revisa el estado del inventario y la actividad reciente de tu negocio.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link className="btn btn-success" to="/sales">
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />
            Nueva venta
          </Link>
          <Link className="btn btn-outline-light" to="/inventory">
            Ver inventario
          </Link>
        </div>
      </header>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? (
        <div className="page-state">
          <Spinner size="sm" role="status" aria-label="Cargando dashboard" />
          <span className="ms-2">Cargando indicadores…</span>
        </div>
      ) : summary ? (
        <>
          <div className="summary-grid dashboard-summary">
            <article className="summary-card">
              <span className="summary-icon">
                <i className="bi bi-box-seam" aria-hidden="true" />
              </span>
              <p className="summary-label">Productos registrados</p>
              <strong className="summary-value">{summary.product_count}</strong>
              <span className="summary-detail">En catálogo</span>
            </article>
            <article className="summary-card">
              <span className="summary-icon summary-icon-warning">
                <i className="bi bi-exclamation-triangle" aria-hidden="true" />
              </span>
              <p className="summary-label">Stock bajo</p>
              <strong className="summary-value">{summary.low_stock_count}</strong>
              <span className="summary-detail">Requieren atención</span>
            </article>
            <article className="summary-card">
              <span className="summary-icon">
                <i className="bi bi-cash-stack" aria-hidden="true" />
              </span>
              <p className="summary-label">Ventas de hoy</p>
              <strong className="summary-value summary-value-currency">
                {formatCurrency(summary.sales_today_total)}
              </strong>
              <span className="summary-detail">
                {summary.sales_today_count} transacciones
              </span>
            </article>
            <article className="summary-card">
              <span className="summary-icon">
                <i className="bi bi-receipt" aria-hidden="true" />
              </span>
              <p className="summary-label">Ventas acumuladas</p>
              <strong className="summary-value summary-value-currency">
                {formatCurrency(summary.sales_total)}
              </strong>
              <span className="summary-detail">{summary.sales_count} totales</span>
            </article>
          </div>

          <div className="dashboard-content-grid">
            <section className="page-card dashboard-panel">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Inventario</p>
                  <h2>Productos con stock bajo</h2>
                </div>
                <Link to="/inventory">Ver todos</Link>
              </div>
              {lowStockProducts.length > 0 ? (
                <Table responsive hover className="inventory-table dashboard-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>SKU</th>
                      <th>Existencias</th>
                      <th>Mínimo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="inventory-product-name">{product.name}</td>
                        <td>{product.sku}</td>
                        <td>
                          <span className="table-stock-alert">{product.stock}</span>
                        </td>
                        <td>{product.minimum_stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div className="empty-panel">
                  <i className="bi bi-check-circle" aria-hidden="true" />
                  <strong>Inventario saludable</strong>
                  <span>No hay productos por debajo del mínimo.</span>
                </div>
              )}
            </section>

            <section className="page-card dashboard-panel">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Actividad</p>
                  <h2>Ventas recientes</h2>
                </div>
                <Link to="/sales">Ver ventas</Link>
              </div>
              {recentSales.length > 0 ? (
                <div className="recent-sales-list">
                  {recentSales.map((sale) => (
                    <div className="recent-sale" key={sale.id}>
                      <span className="recent-sale-icon">
                        <i className="bi bi-receipt" aria-hidden="true" />
                      </span>
                      <div>
                        <strong>Venta #{sale.id}</strong>
                        <span>{formatDate(sale.created_at)}</span>
                      </div>
                      <strong className="recent-sale-total">
                        {formatCurrency(sale.total)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-panel">
                  <i className="bi bi-cart3" aria-hidden="true" />
                  <strong>Aún no hay ventas</strong>
                  <span>Las nuevas ventas aparecerán aquí.</span>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </section>
  )
}
