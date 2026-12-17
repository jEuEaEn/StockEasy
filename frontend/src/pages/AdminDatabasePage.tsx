import { useEffect, useState } from 'react'
import { Alert, Button, Spinner, Table } from 'react-bootstrap'
import {
  getDatabaseSnapshot,
  updateUserRole,
  type AppRole,
  type DatabaseRow,
  type DatabaseSnapshot,
} from '../api/adminApi'

const TABLE_LABELS: Record<keyof DatabaseSnapshot, string> = {
  users: 'Usuarios',
  categories: 'Categorías',
  products: 'Productos',
  sales: 'Ventas',
  sale_details: 'Detalles de ventas',
}

function formatValue(value: string | number | boolean | null): string {
  if (value === null) return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  return String(value)
}

function DataTable({
  title,
  rows,
}: {
  title: string
  rows: DatabaseRow[]
}) {
  const columns = Array.from(
    new Set(rows.flatMap((row) => Object.keys(row))),
  )

  return (
    <section className="page-card database-table-card">
      <h2 className="section-title">{title}</h2>
      {rows.length === 0 ? (
        <p className="page-description">No hay registros.</p>
      ) : (
        <Table responsive hover className="inventory-table database-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={String(row.id ?? rowIndex)}>
                {columns.map((column) => (
                  <td key={column}>{formatValue(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  )
}

export function AdminDatabasePage() {
  const [snapshot, setSnapshot] = useState<DatabaseSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null)

  async function loadSnapshot(): Promise<void> {
    setLoading(true)
    setError(null)
    try {
      setSnapshot(await getDatabaseSnapshot())
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo cargar la base de datos.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getDatabaseSnapshot()
      .then((data) => {
        if (active) setSnapshot(data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudo cargar la base de datos.',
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

  async function changeRole(
    user: DatabaseRow,
    role: AppRole,
  ): Promise<void> {
    const userId = user.id
    if (typeof userId !== 'number') return

    setUpdatingUserId(userId)
    setError(null)
    setNotice(null)
    try {
      await updateUserRole(userId, role)
      setNotice(
        role === 'admin'
          ? 'Permiso de administrador otorgado.'
          : 'Permiso de administrador retirado.',
      )
      await loadSnapshot()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo cambiar el permiso.',
      )
    } finally {
      setUpdatingUserId(null)
    }
  }

  return (
    <section className="page-container database-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Base de datos</h1>
          <p className="page-description">
            Vista administrativa de las tablas operativas. Los hashes de
            contraseñas no se muestran.
          </p>
        </div>
        <Button variant="outline-light" onClick={() => void loadSnapshot()}>
          <i className="bi bi-arrow-clockwise me-2" aria-hidden="true" />
          Actualizar
        </Button>
      </header>

      {error && <Alert variant="danger">{error}</Alert>}
      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}

      {loading ? (
        <div className="page-state">
          <Spinner size="sm" role="status" aria-label="Cargando base de datos" />
          <span className="ms-2">Cargando tablas…</span>
        </div>
      ) : snapshot ? (
        <>
          <section className="page-card database-table-card">
            <h2 className="section-title">Usuarios y permisos</h2>
            <Table responsive hover className="inventory-table database-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Correo</th>
                  <th>Nombre</th>
                  <th>Rol</th>
                  <th>Activo</th>
                  <th>Creado</th>
                  <th>Permiso</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.users.map((user) => {
                  const userId = user.id
                  const role = user.role
                  if (typeof userId !== 'number') return null
                  return (
                    <tr key={userId}>
                      <td>{formatValue(user.id)}</td>
                      <td>{formatValue(user.email)}</td>
                      <td>{formatValue(user.full_name)}</td>
                      <td>{formatValue(user.role)}</td>
                      <td>{formatValue(user.is_active)}</td>
                      <td>{formatValue(user.created_at)}</td>
                      <td>
                        {role === 'admin' ? (
                          <Button
                            size="sm"
                            variant="outline-light"
                            disabled={updatingUserId === userId}
                            onClick={() => void changeRole(user, 'vendedor')}
                          >
                            Retirar admin
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="success"
                            disabled={updatingUserId === userId}
                            onClick={() => void changeRole(user, 'admin')}
                          >
                            Dar admin
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </section>

          {(Object.keys(TABLE_LABELS) as Array<keyof DatabaseSnapshot>)
            .filter((tableName) => tableName !== 'users')
            .map((tableName) => (
              <DataTable
                key={tableName}
                title={TABLE_LABELS[tableName]}
                rows={snapshot[tableName]}
              />
            ))}
        </>
      ) : null}
    </section>
  )
}
