# Backend StockEasy

## Requisitos

- Python 3.11 o posterior
- MySQL 8 y una base de datos accesible

Desde `backend/`, crea un entorno virtual e instala las dependencias:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## Configuración

Configura estas variables en `backend/.env` antes de iniciar la API:

```dotenv
DATABASE_URL=mysql+pymysql://usuario:contraseña@localhost:3306/stockfacil_db
SECRET_KEY=una-clave-aleatoria-larga
CORS_ORIGINS=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=define-una-clave-segura-localmente
```

No uses las credenciales de ejemplo en un entorno real. El proyecto no crea
credenciales predeterminadas.

Inicializa las tablas en MySQL Workbench ejecutando `schema.sql`. Para crear el
usuario administrador después de inicializar la base:

```powershell
.\.venv\Scripts\python.exe -m app.seed
```

Inicia la API desde `backend/`:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

La documentación interactiva estará en `http://localhost:8000/docs`. El login
acepta JSON con `email` y `password`, y el registro acepta `full_name`, `email`
y `password`; las cuentas registradas reciben rol `vendedor`. Los endpoints
protegidos usan JWT Bearer.

## Rutas implementadas

| Método | Ruta | Acceso | Función |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Público | Autentica y emite un token JWT |
| `POST` | `/api/v1/auth/register` | Público | Crea una cuenta vendedor y devuelve el JWT |
| `GET` | `/api/v1/categories` | Autenticado | Lista categorías |
| `POST` | `/api/v1/categories` | Admin | Crea una categoría |
| `GET` | `/api/v1/products` | Autenticado | Lista productos; admite `q`, `category_id` y `low_stock` |
| `POST` | `/api/v1/products` | Admin | Crea un producto |
| `PUT` / `DELETE` | `/api/v1/products/{id}` | Admin | Actualiza o elimina un producto |
| `GET` / `POST` | `/api/v1/sales` | Autenticado | Consulta ventas propias o registra una venta atómica |
| `GET` | `/api/v1/reports/summary` | Autenticado | Devuelve métricas actuales y del día |
| `GET` | `/api/v1/reports/export` | Admin | Descarga un libro XLSX con hojas de inventario y ventas |
| `GET` | `/api/v1/admin/database` | Admin | Devuelve snapshots de tablas sin hashes |
| `PATCH` | `/api/v1/admin/users/{id}/role` | Admin | Otorga o retira el rol administrador |

El hash de contraseñas usa Argon2 mediante `pwdlib` (en lugar de Passlib/Bcrypt).
El login usa JSON para mantener el contrato de la SPA (`email` y `password`);
no requiere `python-multipart`.