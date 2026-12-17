import { useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { LoginCredentials } from '../types'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: '',
    password: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(credentials)
      const state = location.state
      const destination =
        typeof state === 'object' &&
        state !== null &&
        'from' in state &&
        typeof state.from === 'object' &&
        state.from !== null &&
        'pathname' in state.from &&
        typeof state.from.pathname === 'string'
          ? state.from.pathname
          : '/dashboard'
      navigate(destination, { replace: true })
    } catch {
      setError('No se pudo iniciar sesión. Revisa tus credenciales.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="app-brand mb-4">
          <span className="app-brand-mark">
            <i className="bi bi-box-seam" aria-hidden="true" />
          </span>
          <span>StockEasy</span>
        </div>
        <h1 className="h3 mb-2">Bienvenido</h1>
        <p className="page-description mb-4">Ingresa a tu cuenta para continuar.</p>
        {error && <Alert variant="danger">{error}</Alert>}
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="login-email">
            <Form.Label>Correo electrónico</Form.Label>
            <Form.Control
              type="email"
              autoComplete="username"
              required
              value={credentials.email}
              onChange={(event) =>
                setCredentials({ ...credentials, email: event.target.value })
              }
            />
          </Form.Group>
          <Form.Group className="mb-4" controlId="login-password">
            <Form.Label>Contraseña</Form.Label>
            <Form.Control
              type="password"
              autoComplete="current-password"
              required
              value={credentials.password}
              onChange={(event) =>
                setCredentials({ ...credentials, password: event.target.value })
              }
            />
          </Form.Group>
          <Button className="login-submit w-100" type="submit" disabled={submitting}>
            {submitting ? 'Ingresando…' : 'Iniciar sesión'}
          </Button>
        </Form>
        <p className="auth-switch-link">
          ¿No tienes cuenta? <Link to="/register">Crear cuenta</Link>
        </p>
      </section>
    </main>
  )
}
