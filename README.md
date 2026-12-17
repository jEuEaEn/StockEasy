# StockFácil / StockEasy

StockEasy es una aplicación administrativa para controlar productos,
categorías, existencias, ventas y reportes. Está formada por:

- **Frontend:** React, Vite, TypeScript, React Router, Axios, Bootstrap y
  React-Bootstrap.
- **Backend:** Python, FastAPI, SQLAlchemy, PyMySQL y MySQL.
- **Seguridad:** JWT y contraseñas cifradas con Argon2 mediante `pwdlib`.

## Estado funcional

- Acceso público con inicio de sesión y registro.
- Cuentas registradas con rol `vendedor`.
- Permisos administrativos para crear/editar/eliminar productos y categorías,
  exportar reportes y gestionar roles.
- Inventario con búsqueda por texto, categoría y stock bajo.
- Ventas atómicas con validación y descuento de existencias.
- Dashboard, reportes XLSX y vista de tablas exclusiva para administradores.

## Requisitos

- Windows 10/11 o entorno equivalente.
- Node.js y npm compatibles con Vite 8.
- Python 3.11 o posterior.
- MySQL Server 8 y MySQL Workbench.

## Configuración rápida

### 1. Base de datos

Ejecuta `backend/schema.sql` en MySQL Workbench o crea/verifica la base
`stockfacil_db`.

### 2. Backend

Desde `backend/`:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Edita `backend/.env` antes de iniciar la API. Los nombres disponibles están
documentados en `backend/.env.example`; no reutilices contraseñas reales en
archivos compartidos.

Si se desea crear el usuario administrador inicial:

```powershell
.\.venv\Scripts\python.exe -m app.seed
```

El usuario/contraseña se define mediante `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
El servidor estará en `http://127.0.0.1:8000` y Swagger en
`http://127.0.0.1:8000/docs`.

### 3. Frontend

Desde `frontend/`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

La interfaz estará en `http://localhost:5173`. `VITE_API_URL` debe apuntar al
servidor FastAPI, normalmente `http://localhost:8000`.

## Uso

1. Abre la aplicación y crea una cuenta o inicia sesión.
2. En **Inventario**, busca por texto/SKU, categoría o stock bajo.
3. Los administradores pueden crear categorías y productos.
4. En **Ventas**, registra una venta; el stock se valida y actualiza
   transaccionalmente.
5. En **Reportes**, revisa métricas y exporta XLSX si tienes rol `admin`.
6. Solo administradores ven **Base de datos**, incluyendo el contenido de las
   tablas y la gestión de roles.

Los hashes de contraseñas no se exponen en la interfaz ni en el endpoint de
snapshot administrativo.

## Rutas principales de API

| Método | Ruta | Acceso |
| --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Público |
| `POST` | `/api/v1/auth/register` | Público |
| `GET` | `/api/v1/categories` | Autenticado |
| `POST` | `/api/v1/categories` | Admin |
| `GET` | `/api/v1/products` | Autenticado |
| `POST`, `PUT`, `DELETE` | `/api/v1/products` y `/api/v1/products/{id}` | Admin |
| `GET`, `POST` | `/api/v1/sales` | Autenticado |
| `GET` | `/api/v1/reports/summary` | Autenticado |
| `GET` | `/api/v1/reports/export` | Admin |
| `GET` | `/api/v1/admin/database` | Admin |
| `PATCH` | `/api/v1/admin/users/{id}/role` | Admin |

Consulte Swagger para parámetros, esquemas y respuestas actualizados.

## Verificación

Desde la raíz:

```powershell
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build

Push-Location backend
.\.venv\Scripts\python.exe -m pytest
Pop-Location
```

## Seguridad y operación

- No agregues contraseñas reales a Git.
- Mantén `.env` fuera del control de versiones.
- Genera `SECRET_KEY` con una cadena larga y aleatoria.
- En producción, limita CORS a los orígenes reales y usa HTTPS.
- Valida y respalda la base de datos antes de eliminar cuentas o registros.
