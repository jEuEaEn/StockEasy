import { Nav } from 'react-bootstrap'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { to: '/inventory', label: 'Inventario', icon: 'bi-box-seam' },
  { to: '/sales', label: 'Ventas', icon: 'bi-cart' },
  { to: '/reports', label: 'Reportes', icon: 'bi-bar-chart' },
  { to: '/documentation', label: 'Guía de uso', icon: 'bi-book' },
]

export function Sidebar() {
  const { user } = useAuth()
  const visibleLinks =
    user?.role === 'admin'
      ? [
          ...links,
          {
            to: '/database',
            label: 'Base de datos',
            icon: 'bi-database',
          },
        ]
      : links

  return (
    <Nav className="app-sidebar flex-column">
      <p className="app-sidebar-label">Menú principal</p>
      <div className="nav flex-column">
        {visibleLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <i className={`bi ${link.icon}`} aria-hidden="true" />
            {link.label}
          </NavLink>
        ))}
      </div>
    </Nav>
  )
}
