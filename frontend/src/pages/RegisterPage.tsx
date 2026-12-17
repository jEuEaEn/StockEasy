import { useState, type FormEvent } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { RegistrationInput } from '../types'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<RegistrationInput & { confirmPassword: string }>({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (values.password !== values.confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      navigate('/dashboard', { replace: true })
    } catch {
      setError('No se pudo crear la cuenta. Verifica los datos o prueba con otro correo.')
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
        <h1 className="h3 mb-2">Crear cuenta</h1>
        <p className="page-description mb-4">
          Regístrate para empezar a gestionar tu inventario.
        </p>
        {error && <Alert variant="danger">{error}</Alert>}
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="register-name">
            <Form.Label>Nombre completo</Form.Label>
            <Form.Control
              type="text"
              autoComplete="name"
              minLength={2}
              maxLength={150}
              required
              value={values.full_name}
              onChange={(event) =>
                setValues({ ...values, full_name: event.target.value })
              }
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="register-email">
            <Form.Label>Correo electrónico</Form.Label>
            <Form.Control
              type="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={(event) =>
                setValues({ ...values, email: event.target.value })
              }
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="register-password">
            <Form.Label>Contraseña</Form.Label>
            <Form.Control
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={values.password}
              onChange={(event) =>
                setValues({ ...values, password: event.target.value })
              }
            />
            <Form.Text className="auth-help-text">
              Usa al menos 8 caracteres.
            </Form.Text>
          </Form.Group>
          <Form.Group className="mb-4" controlId="register-confirm-password">
            <Form.Label>Confirmar contraseña</Form.Label>
            <Form.Control
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={values.confirmPassword}
              onChange={(event) =>
                setValues({ ...values, confirmPassword: event.target.value })
              }
            />
          </Form.Group>
          <Button
            className="login-submit w-100"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </Button>
        </Form>
        <p className="auth-switch-link">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </section>
    </main>
  )
}
