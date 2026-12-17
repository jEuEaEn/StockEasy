import { Accordion } from 'react-bootstrap'

export function DocumentationPage() {
  return (
    <section className="page-container documentation-page">
      <header className="page-header documentation-header">
        <div>
          <p className="dashboard-eyebrow">Centro de ayuda</p>
          <h1 className="page-title">Guía de uso</h1>
          <p className="page-description">
            Cómo funciona StockEasy y qué puede hacer cada rol.
          </p>
        </div>
      </header>

      <div className="docs-quick-grid">
        <article className="docs-quick-card">
          <i className="bi bi-person-badge" aria-hidden="true" />
          <div>
            <h2>Vendedor</h2>
            <p>Consulta inventario, registra ventas y revisa reportes.</p>
          </div>
        </article>
        <article className="docs-quick-card">
          <i className="bi bi-shield-lock" aria-hidden="true" />
          <div>
            <h2>Administrador</h2>
            <p>Gestiona productos, categorías, permisos y exportaciones.</p>
          </div>
        </article>
        <article className="docs-quick-card">
          <i className="bi bi-database" aria-hidden="true" />
          <div>
            <h2>Datos protegidos</h2>
            <p>La vista de base de datos oculta hashes de contraseñas.</p>
          </div>
        </article>
      </div>

      <Accordion defaultActiveKey="0" className="documentation-accordion">
        <Accordion.Item eventKey="0">
          <Accordion.Header>Inicio de sesión y cuentas</Accordion.Header>
          <Accordion.Body>
            <p>
              Usa <strong>Iniciar sesión</strong> con un correo registrado o abre
              <strong> Crear cuenta</strong>. Las cuentas nuevas tienen rol
              <strong> vendedor</strong> y no pueden concederse permisos de
              administrador desde el registro.
            </p>
            <p className="mb-0">
              La sesión se guarda temporalmente y expira según la configuración
              del token. Al cerrar sesión se eliminan el token y los datos de
              usuario almacenados en la sesión del navegador.
            </p>
          </Accordion.Body>
        </Accordion.Item>

        <Accordion.Item eventKey="1">
          <Accordion.Header>Inventario y categorías</Accordion.Header>
          <Accordion.Body>
            <p>
              Busca productos por nombre o SKU desde la barra de búsqueda.
              Combina texto, categoría y el interruptor de stock bajo para
              reducir resultados.
            </p>
            <p>
              Los administradores pueden crear categorías y asignarlas al crear
              o editar un producto. Un producto puede quedar sin categoría.
            </p>
            <p className="mb-0">
              El badge distingue existencias normales de productos con stock igual
              o inferior al mínimo configurado.
            </p>
          </Accordion.Body>
        </Accordion.Item>

        <Accordion.Item eventKey="2">
          <Accordion.Header>Ventas y existencias</Accordion.Header>
          <Accordion.Body>
            <p>
              Selecciona uno o varios productos, indica cantidades y el método
              de pago. El sistema valida que haya existencias suficientes.
            </p>
            <p className="mb-0">
              Una venta se procesa como una operación transaccional: si falla un
              producto o el stock no alcanza, no se crea la venta ni se descuenta
              el inventario.
            </p>
          </Accordion.Body>
        </Accordion.Item>

        <Accordion.Item eventKey="3">
          <Accordion.Header>Permisos y base de datos</Accordion.Header>
          <Accordion.Body>
            <p>
              Solo los administradores ven la pestaña <strong>Base de datos</strong>.
              Desde ella pueden consultar las tablas principales y otorgar o retirar
              el rol administrador a otros usuarios.
            </p>
            <p className="mb-0">
              No es posible retirarse el permiso al usuario que realiza la acción
              ni dejar el sistema sin al menos un administrador activo.
            </p>
          </Accordion.Body>
        </Accordion.Item>

        <Accordion.Item eventKey="4">
          <Accordion.Header>Reportes y exportación</Accordion.Header>
          <Accordion.Body>
            <p>
              Dashboard y Reportes muestran métricas de productos, ventas y stock
              bajo. Los vendedores pueden consultar las métricas permitidas.
            </p>
            <p className="mb-0">
              La descarga XLSX está reservada a administradores y contiene hojas
              de inventario y ventas.
            </p>
          </Accordion.Body>
        </Accordion.Item>

        <Accordion.Item eventKey="5">
          <Accordion.Header>Problemas comunes</Accordion.Header>
          <Accordion.Body>
            <ul>
              <li>
                Si aparece un error de conexión, confirma que FastAPI esté
                iniciado y que <code>VITE_API_URL</code> apunte al servidor.
              </li>
              <li>
                Si MySQL rechaza la conexión, verifica servidor, puerto, base,
                usuario y contraseña configurados en <code>backend/.env</code>.
              </li>
              <li>
                Si una ruta protegida responde 401, vuelve a iniciar sesión.
              </li>
              <li>
                Si 403 aparece en una acción de administración, la cuenta no
                tiene el rol requerido.
              </li>
            </ul>
          </Accordion.Body>
        </Accordion.Item>
      </Accordion>
    </section>
  )
}
