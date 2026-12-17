import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap'
import { createSale, getSales } from '../api/salesApi'
import { useProducts } from '../hooks/useProducts'
import type { Sale } from '../types'
import { formatCurrency, formatDate } from '../utils/formatters'

interface SaleLine {
  product_id: string
  quantity: string
}

const EMPTY_LINE: SaleLine = { product_id: '', quantity: '1' }

export function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loadingSales, setLoadingSales] = useState(true)
  const [salesError, setSalesError] = useState<string | null>(null)
  const [saleError, setSaleError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [refreshSales, setRefreshSales] = useState(0)
  const [refreshProducts, setRefreshProducts] = useState(0)
  const [paymentMethod, setPaymentMethod] =
    useState<Sale['payment_method']>('efectivo')
  const [lines, setLines] = useState<SaleLine[]>([{ ...EMPTY_LINE }])
  const { products, loading: loadingProducts, error: productsError } =
    useProducts(undefined, refreshProducts)

  useEffect(() => {
    let active = true
    getSales()
      .then((result) => {
        if (active) setSales(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setSalesError(
            cause instanceof Error ? cause.message : 'No se pudieron cargar las ventas.',
          )
        }
      })
      .finally(() => {
        if (active) setLoadingSales(false)
      })
    return () => {
      active = false
    }
  }, [refreshSales])

  const total = useMemo(
    () =>
      lines.reduce((sum, line) => {
        const product = products.find(
          (item) => item.id === Number(line.product_id),
        )
        const quantity = Number(line.quantity)
        return sum + (product ? product.price * quantity : 0)
      }, 0),
    [lines, products],
  )

  function updateLine(index: number, patch: Partial<SaleLine>): void {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaleError(null)
    setNotice(null)
    const items = lines
      .filter((line) => line.product_id && Number(line.quantity) > 0)
      .map((line) => ({
        product_id: Number(line.product_id),
        quantity: Number(line.quantity),
      }))
    if (items.length === 0) {
      setSaleError('Agrega al menos un producto a la venta.')
      return
    }

    setSubmitting(true)
    try {
      await createSale({ payment_method: paymentMethod, items })
      setLoadingSales(true)
      setSalesError(null)
      setNotice('Venta registrada y existencias actualizadas.')
      setLines([{ ...EMPTY_LINE }])
      setRefreshSales((value) => value + 1)
      setRefreshProducts((value) => value + 1)
    } catch (cause: unknown) {
      setSaleError(
        cause instanceof Error ? cause.message : 'No se pudo registrar la venta.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Ventas</h1>
          <p className="page-description">
            Registra una venta y consulta las transacciones recientes.
          </p>
        </div>
      </header>

      {productsError && <Alert variant="danger">{productsError.message}</Alert>}
      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      <div className="sales-layout">
        <section className="page-card sales-form-card">
          <h2 className="section-title">Nueva venta</h2>
          {saleError && <Alert variant="danger">{saleError}</Alert>}
          {loadingProducts ? (
            <Spinner size="sm" role="status" aria-label="Cargando productos" />
          ) : (
            <Form onSubmit={handleSubmit}>
              {lines.map((line, index) => {
                const selected = products.find(
                  (product) => product.id === Number(line.product_id),
                )
                return (
                  <div className="sale-line" key={`sale-line-${index}`}>
                    <Form.Group className="sale-product-field">
                      <Form.Label>Producto</Form.Label>
                      <Form.Select
                        required
                        value={line.product_id}
                        onChange={(event) =>
                          updateLine(index, { product_id: event.target.value })
                        }
                      >
                        <option value="">Selecciona un producto</option>
                        {products
                          .filter(
                            (product) =>
                              product.stock > 0 ||
                              product.id === Number(line.product_id),
                          )
                          .map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} — {product.stock} disponibles
                            </option>
                          ))}
                      </Form.Select>
                    </Form.Group>
                    <Form.Group className="sale-quantity-field">
                      <Form.Label>Cantidad</Form.Label>
                      <Form.Control
                        type="number"
                        required
                        min="1"
                        max={selected?.stock}
                        step="1"
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(index, { quantity: event.target.value })
                        }
                      />
                    </Form.Group>
                    {lines.length > 1 && (
                      <Button
                        className="sale-remove-line"
                        variant="link"
                        aria-label="Quitar producto de la venta"
                        onClick={() =>
                          setLines((current) =>
                            current.filter((_, lineIndex) => lineIndex !== index),
                          )
                        }
                      >
                        <i className="bi bi-x-lg" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )
              })}

              <Button
                type="button"
                variant="outline-light"
                size="sm"
                onClick={() => setLines((current) => [...current, { ...EMPTY_LINE }])}
              >
                <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                Agregar producto
              </Button>

              <Form.Group className="mt-4" controlId="sale-payment-method">
                <Form.Label>Método de pago</Form.Label>
                <Form.Select
                  value={paymentMethod}
                  onChange={(event) => {
                    const value = event.target.value
                    if (
                      value === 'efectivo' ||
                      value === 'tarjeta' ||
                      value === 'transferencia'
                    ) {
                      setPaymentMethod(value)
                    }
                  }}
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="transferencia">Transferencia</option>
                </Form.Select>
              </Form.Group>

              <div className="sale-total">
                <span>Total</span>
                <strong>{formatCurrency(total)}</strong>
              </div>
              <Button
                className="w-100"
                variant="success"
                type="submit"
                disabled={
                  submitting ||
                  loadingProducts ||
                  products.length === 0 ||
                  lines.some(
                    (line) =>
                      !line.product_id ||
                      Number(line.quantity) < 1 ||
                      Number(line.quantity) >
                        (products.find(
                          (product) => product.id === Number(line.product_id),
                        )?.stock ?? 0),
                  )
                }
              >
                {submitting ? 'Registrando…' : 'Registrar venta'}
              </Button>
            </Form>
          )}
        </section>

        <section className="page-card sales-history-card">
          <h2 className="section-title">Ventas recientes</h2>
          {salesError && <Alert variant="danger">{salesError}</Alert>}
          {loadingSales ? (
            <div className="page-state">
              <Spinner size="sm" role="status" aria-label="Cargando ventas" />
              <span className="ms-2">Cargando ventas…</span>
            </div>
          ) : (
            <Table responsive className="inventory-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Pago</th>
                  <th>Artículos</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{formatDate(sale.created_at)}</td>
                    <td>{sale.payment_method}</td>
                    <td>{sale.details.reduce((sum, item) => sum + item.quantity, 0)}</td>
                    <td>{formatCurrency(sale.total)}</td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={4} className="inventory-empty">
                      Aún no hay ventas registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          )}
        </section>
      </div>
    </section>
  )
}
