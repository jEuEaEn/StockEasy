import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Alert, Button, Form, Modal, Spinner, Table } from 'react-bootstrap'
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from '../api/productsApi'
import { createCategory, getCategories } from '../api/categoriesApi'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { StockBadge } from '../components/ui/StockBadge'
import { useAuth } from '../hooks/useAuth'
import { useDebounce } from '../hooks/useDebounce'
import { useProducts } from '../hooks/useProducts'
import type { Product, ProductInput } from '../types'
import type { Category } from '../types'
import { formatCurrency } from '../utils/formatters'

interface ProductFormValues {
  name: string
  description: string
  sku: string
  purchase_price: string
  price: string
  stock: string
  minimum_stock: string
  category_id: string
}

const EMPTY_FORM: ProductFormValues = {
  name: '',
  description: '',
  sku: '',
  purchase_price: '0',
  price: '',
  stock: '0',
  minimum_stock: '0',
  category_id: '',
}

export function InventoryPage() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryDescription, setNewCategoryDescription] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormValues>(EMPTY_FORM)
  const [actionError, setActionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const debouncedQuery = useDebounce(query.trim(), 300)
  const filters = useMemo(
    () => ({
      q: debouncedQuery || undefined,
      low_stock: lowStockOnly || undefined,
      category_id: selectedCategoryId
        ? Number(selectedCategoryId)
        : undefined,
    }),
    [debouncedQuery, lowStockOnly, selectedCategoryId],
  )
  const { products, loading, error } = useProducts(filters, refreshKey)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    let active = true
    getCategories()
      .then((result) => {
        if (active) setCategories(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setActionError(
            cause instanceof Error
              ? cause.message
              : 'No se pudieron cargar las categorías.',
          )
        }
      })

    return () => {
      active = false
    }
  }, [])

  function startCreate(): void {
    setEditingProduct(null)
    setForm(EMPTY_FORM)
    setActionError(null)
    setShowForm(true)
  }

  function startEdit(product: Product): void {
    setEditingProduct(product)
    setForm({
      name: product.name,
      description: product.description ?? '',
      sku: product.sku,
      purchase_price: String(product.purchase_price),
      price: String(product.price),
      stock: String(product.stock),
      minimum_stock: String(product.minimum_stock),
      category_id: product.category_id ? String(product.category_id) : '',
    })
    setActionError(null)
    setShowForm(true)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setActionError(null)
    const input: ProductInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      sku: form.sku.trim(),
      purchase_price: Number(form.purchase_price),
      price: Number(form.price),
      stock: Number(form.stock),
      minimum_stock: Number(form.minimum_stock),
      category_id: form.category_id ? Number(form.category_id) : null,
    }

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, input)
        setNotice('Producto actualizado correctamente.')
      } else {
        await createProduct(input)
        setNotice('Producto agregado al inventario.')
      }
      setShowForm(false)
      setRefreshKey((value) => value + 1)
    } catch (cause: unknown) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo guardar el producto.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(): Promise<void> {
    if (!productToDelete) return
    setActionError(null)
    try {
      await deleteProduct(productToDelete.id)
      setProductToDelete(null)
      setNotice('Producto eliminado.')
      setRefreshKey((value) => value + 1)
    } catch (cause: unknown) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo eliminar el producto.',
      )
      setProductToDelete(null)
    }
  }

  async function handleCreateCategory(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault()
    setActionError(null)
    try {
      const category = await createCategory({
        name: newCategoryName.trim(),
        description: newCategoryDescription.trim() || null,
      })
      setCategories((current) =>
        [...current, category].sort((a, b) => a.name.localeCompare(b.name)),
      )
      setNewCategoryName('')
      setNewCategoryDescription('')
      setShowCategoryForm(false)
      setNotice('Categoría creada.')
    } catch (cause: unknown) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo crear la categoría.',
      )
    }
  }

  return (
    <section className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Inventario</h1>
          <p className="page-description">
            Consulta las existencias y el estado de tus productos.
          </p>
        </div>
        {isAdmin && (
          <div className="d-flex gap-2">
            <Button
              variant="outline-light"
              onClick={() => setShowCategoryForm(true)}
            >
              <i className="bi bi-tags me-2" aria-hidden="true" />
              Nueva categoría
            </Button>
            <Button variant="success" onClick={startCreate}>
              <i className="bi bi-plus-lg me-2" aria-hidden="true" />
              Nuevo producto
            </Button>
          </div>
        )}
      </header>

      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {actionError && !showForm && <Alert variant="danger">{actionError}</Alert>}
      {error && <Alert variant="danger">{error.message}</Alert>}

      <div className="inventory-toolbar">
        <Form.Control
          className="inventory-search"
          type="search"
          aria-label="Buscar producto por nombre o SKU"
          placeholder="Buscar por producto o SKU"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Form.Check
          className="low-stock-filter"
          type="switch"
          id="low-stock-only"
          label="Solo stock bajo"
          checked={lowStockOnly}
          onChange={(event) => setLowStockOnly(event.target.checked)}
        />
        <Form.Select
          aria-label="Filtrar por categoría"
          value={selectedCategoryId}
          onChange={(event) => setSelectedCategoryId(event.target.value)}
        >
          <option value="">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Form.Select>
      </div>

      {loading ? (
        <div className="page-state">
          <Spinner size="sm" role="status" aria-label="Cargando inventario" />
          <span className="ms-2">Cargando inventario…</span>
        </div>
      ) : (
        <div className="page-card">
          <Table responsive className="inventory-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>SKU</th>
                <th>Categoría</th>
                <th>Precio venta</th>
                <th>Existencias</th>
                {isAdmin && <th aria-label="Acciones" />}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="inventory-product-name">{product.name}</td>
                  <td>{product.sku}</td>
                  <td>
                    {categories.find(
                      (category) => category.id === product.category_id,
                    )?.name ?? 'Sin categoría'}
                  </td>
                  <td>{formatCurrency(product.price)}</td>
                  <td><StockBadge product={product} /></td>
                  {isAdmin && (
                    <td className="text-end">
                      <Button
                        variant="link"
                        size="sm"
                        aria-label={`Editar ${product.name}`}
                        onClick={() => startEdit(product)}
                      >
                        <i className="bi bi-pencil" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="link"
                        size="sm"
                        className="text-danger"
                        aria-label={`Eliminar ${product.name}`}
                        onClick={() => setProductToDelete(product)}
                      >
                        <i className="bi bi-trash" aria-hidden="true" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="inventory-empty">
                    No hay productos que coincidan con esta búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      )}

      <Modal show={showForm} onHide={() => setShowForm(false)} centered>
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingProduct ? 'Editar producto' : 'Nuevo producto'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {actionError && <Alert variant="danger">{actionError}</Alert>}
            <Form.Group className="mb-3" controlId="product-name">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                required
                maxLength={150}
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="product-sku">
              <Form.Label>SKU</Form.Label>
              <Form.Control
                required
                maxLength={80}
                value={form.sku}
                onChange={(event) =>
                  setForm({ ...form, sku: event.target.value })
                }
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="product-description">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="product-category">
              <Form.Label>Categoría</Form.Label>
              <Form.Select
                value={form.category_id}
                onChange={(event) =>
                  setForm({ ...form, category_id: event.target.value })
                }
              >
                <option value="">Sin categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <div className="row">
              <Form.Group className="col-sm-6 mb-3" controlId="product-purchase-price">
                <Form.Label>Precio de compra</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.purchase_price}
                  onChange={(event) =>
                    setForm({ ...form, purchase_price: event.target.value })
                  }
                />
              </Form.Group>
              <Form.Group className="col-sm-6 mb-3" controlId="product-sale-price">
                <Form.Label>Precio de venta</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(event) =>
                    setForm({ ...form, price: event.target.value })
                  }
                />
              </Form.Group>
              <Form.Group className="col-sm-6 mb-3" controlId="product-stock">
                <Form.Label>Existencias</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.stock}
                  onChange={(event) =>
                    setForm({ ...form, stock: event.target.value })
                  }
                />
              </Form.Group>
              <Form.Group className="col-sm-6 mb-3" controlId="product-minimum-stock">
                <Form.Label>Stock mínimo</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.minimum_stock}
                  onChange={(event) =>
                    setForm({ ...form, minimum_stock: event.target.value })
                  }
                />
              </Form.Group>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-light" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button variant="success" type="submit" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal
        show={showCategoryForm}
        onHide={() => setShowCategoryForm(false)}
        centered
      >
        <Form onSubmit={handleCreateCategory}>
          <Modal.Header closeButton>
            <Modal.Title>Nueva categoría</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {actionError && <Alert variant="danger">{actionError}</Alert>}
            <Form.Group className="mb-3" controlId="category-name">
              <Form.Label>Nombre</Form.Label>
              <Form.Control
                required
                maxLength={100}
                value={newCategoryName}
                onChange={(event) => setNewCategoryName(event.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="category-description">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={newCategoryDescription}
                onChange={(event) =>
                  setNewCategoryDescription(event.target.value)
                }
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline-light"
              onClick={() => setShowCategoryForm(false)}
            >
              Cancelar
            </Button>
            <Button variant="success" type="submit">
              Crear categoría
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal
        show={productToDelete !== null}
        title="Eliminar producto"
        message={`¿Seguro que deseas eliminar ${productToDelete?.name ?? 'este producto'}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={() => void handleDelete()}
        onHide={() => setProductToDelete(null)}
      />
    </section>
  )
}
