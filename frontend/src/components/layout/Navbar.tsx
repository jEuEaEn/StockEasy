import { Button, Container, Navbar as BootstrapNavbar } from 'react-bootstrap'
import { useAuth } from '../../hooks/useAuth'

export function Navbar() {
  const { user, logout } = useAuth()

  return (
    <BootstrapNavbar bg="dark" variant="dark" className="app-topbar">
      <Container fluid>
        <BootstrapNavbar.Brand href="/dashboard" className="app-brand">
          <span className="app-brand-mark">
            <i className="bi bi-box-seam" aria-hidden="true" />
          </span>
          StockEasy
        </BootstrapNavbar.Brand>
        <div className="d-flex align-items-center gap-3">
          <span className="app-user-name">{user?.full_name}</span>
          <Button size="sm" variant="outline-light" onClick={logout}>
            Cerrar sesión
          </Button>
        </div>
      </Container>
    </BootstrapNavbar>
  )
}
