import { useEffect, useState } from 'react'
import { Alert, Button, Spinner, Table } from 'react-bootstrap'
import {
  downloadInventoryReport,
  getDashboardSummary,
} from '../api/reportsApi'
import { useAuth } from '../hooks/useAuth'
import type { DashboardSummary } from '../types'
import { formatCurrency } from '../utils/formatters'

export function ReportsPage() {
  const { user } = useAuth()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getDashboardSummary()
      .then((result) => {
        if (active) setSummary(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudieron cargar los reportes.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleExport(): Promise<void> {
    setError(null)
    setNotice(null)
    setDownloading(true)
    try {
      const file = await downloadInventoryReport()
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'stockfacil-inventario.xlsx'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('El reporte de inventario se descargó.')
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo descargar el reporte.',
      )
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Reportes</h1>
          <p className="page-description">
            Métricas de actividad y exportación de inventario.
          </p>
        </div>
        {user?.role === 'admin' && (
          <Button
            variant="success"
            onClick={() => void handleExport()}
            disabled={downloading}
          >
            <i className="bi bi-file-earmark-spreadsheet me-2" aria-hidden="true" />
            {downloading ? 'Preparando…' : 'Exportar inventario'}
          </Button>
        )}
      </header>

      {error && <Alert variant="danger">{error}</Alert>}
      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {loading ? (
        <div className="page-state">
          <Spinner size="sm" role="status" aria-label="Cargando reportes" />
          <span className="ms-2">Cargando reportes…</span>
        </div>
      ) : summary ? (
        <>
          <div className="report-overview-grid">
            <article className="report-kpi">
              <i className="bi bi-calendar-check" aria-hidden="true" />
              <div>
                <span>Ventas de hoy</span>
                <strong>{formatCurrency(summary.sales_today_total)}</strong>
              </div>
              <small>{summary.sales_today_count} transacciones</small>
            </article>
            <article className="report-kpi">
              <i className="bi bi-currency-dollar" aria-hidden="true" />
              <div>
                <span>Ventas acumuladas</span>
                <strong>{formatCurrency(summary.sales_total)}</strong>
              </div>
              <small>{summary.sales_count} ventas totales</small>
            </article>
            <article className="report-kpi report-kpi-warning">
              <i className="bi bi-exclamation-diamond" aria-hidden="true" />
              <div>
                <span>Stock bajo</span>
                <strong>{summary.low_stock_count}</strong>
              </div>
              <small>Productos por revisar</small>
            </article>
          </div>
          <div className="reports-grid">
            <section className="page-card report-section">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Operación</p>
                  <h2>Resumen de actividad</h2>
                </div>
              </div>
              <Table responsive className="inventory-table report-table">
                <tbody>
                  <tr>
                    <th scope="row">Productos registrados</th>
                    <td>{summary.product_count}</td>
                  </tr>
                  <tr>
                    <th scope="row">Ventas de hoy</th>
                    <td>{formatCurrency(summary.sales_today_total)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Transacciones de hoy</th>
                    <td>{summary.sales_today_count}</td>
                  </tr>
                  <tr>
                    <th scope="row">Ventas acumuladas</th>
                    <td>{formatCurrency(summary.sales_total)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Productos con stock bajo</th>
                    <td>{summary.low_stock_count}</td>
                  </tr>
                </tbody>
              </Table>
            </section>
            <section className="page-card report-section export-callout">
              <span className="export-callout-icon">
                <i className="bi bi-file-earmark-spreadsheet" aria-hidden="true" />
              </span>
              <p className="panel-kicker">Exportación</p>
              <h2>Inventario y ventas</h2>
              <p>
                Descarga un libro Excel con las hojas de inventario y ventas.
              </p>
              {user?.role === 'admin' ? (
                <Button
                  variant="success"
                  onClick={() => void handleExport()}
                  disabled={downloading}
                >
                  {downloading ? 'Preparando…' : 'Descargar XLSX'}
                </Button>
              ) : (
                <small>Disponible para administradores.</small>
              )}
            </section>
          </div>
          {user?.role !== 'admin' && (
            <p className="page-description mt-3">
              La exportación del inventario está disponible para administradores.
            </p>
          )}
        </>
      ) : null}
    </section>
  )
}
