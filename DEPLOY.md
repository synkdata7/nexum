# Nexum - Guía de Despliegue

## Requisitos Previos

- **Docker** >= 20.10
- **Docker Compose** >= 2.0
- Un servidor con al menos **2 GB de RAM** y **2 CPU cores**
- (Opcional) Un dominio configurado con DNS apuntando a tu servidor IP

---

## Opción 1: Despliegue Rápido con Docker Compose (Recomendado)

### Paso 1: Subir archivos al servidor

Sube todo el contenido de esta carpeta a tu servidor (SCP, SFTP, FileZilla, etc.):

```bash
scp -r ./nexum/ root@tu-servidor:/opt/nexum/
```

### Paso 2: Configurar dominio (si aplica)

Edita el archivo `Caddyfile` y reemplaza `nexum.tudominio.com` con tu dominio real:

```bash
nano /opt/nexum/Caddyfile
```

> Si no tienes dominio, descomenta el bloque `:80` y comenta el bloque del dominio.

### Paso 3: Construir e iniciar

```bash
cd /opt/nexum
docker compose up -d --build
```

Esto hará lo siguiente automáticamente:
1. Construir la imagen de Nexum (Next.js + Prisma + SQLite)
2. Iniciar el contenedor de Caddy (reverse proxy + SSL automático)
3. Crear la base de datos SQLite con los 127 servicios pre-cargados
4. Crear el usuario administrador: **admin@nexum.io** / **admin123**

### Paso 4: Verificar que funciona

```bash
docker compose ps
docker compose logs -f nexum
```

Abre en tu navegador:
- **Con dominio:** `https://nexum.tudominio.com`
- **Sin dominio:** `http://tu-ip-servidor`

---

## Opción 2: Despliegue Manual (sin Docker)

### Requisitos

- **Node.js** >= 18 o **Bun** >= 1.0
- **SQLite3**

### Paso 1: Instalar dependencias

```bash
cd /opt/nexum
bun install
```

### Paso 2: Configurar base de datos

```bash
export DATABASE_URL="file:./data/nexum.db"
mkdir -p data

bunx prisma db push
bunx prisma generate
bunx prisma db seed
```

### Paso 3: Construir

```bash
bun run build
```

### Paso 4: Iniciar

```bash
DATABASE_URL="file:./data/nexum.db" bun run start
```

---

## Comandos Útiles Docker

```bash
# Ver estado de contenedores
docker compose ps

# Ver logs en tiempo real
docker compose logs -f

# Reiniciar servicios
docker compose restart

# Detener todo
docker compose down

# Actualizar la aplicación (después de subir archivos nuevos)
docker compose up -d --build

# Acceder a la base de datos SQLite
docker compose exec nexum sh
apk add sqlite
sqlite3 /app/data/nexum.db

# Hacer backup de la base de datos
docker cp nexum-app:/app/data/nexum.db ./backup-$(date +%Y%m%d).db
```

---

## Variables de Entorno

| Variable | Valor por defecto | Descripción |
|----------|------------------|-------------|
| `NODE_ENV` | `production` | Entorno de ejecución |
| `DATABASE_URL` | `file:/app/data/nexum.db` | Ruta de la base de datos SQLite |
| `PORT` | `3000` | Puerto interno de la aplicación |

Puedes sobreescribir estas variables en `docker-compose.yml` bajo `environment`.

---

## Estructura de Archivos

```
nexum/
├── Dockerfile              # Imagen Docker de la aplicación
├── docker-compose.yml      # Orquestación de servicios
├── Caddyfile               # Configuración del reverse proxy (SSL)
├── .dockerignore           # Archivos excluidos del Docker build
├── docker/
│   └── entrypoint.sh       # Script de inicio (migraciones + seed)
├── prisma/
│   ├── schema.prisma       # Esquema de base de datos
│   └── seed.ts             # Datos iniciales (127 servicios, admin)
├── src/
│   ├── app/
│   │   ├── page.tsx        # Aplicación principal (SPA)
│   │   ├── layout.tsx      # Layout global
│   │   ├── globals.css     # Estilos
│   │   └── api/            # Rutas API (REST)
│   ├── components/ui/      # Componentes UI (shadcn)
│   ├── hooks/              # Hooks personalizados
│   └── lib/                # Utilidades (DB, Auth)
├── public/                 # Archivos estáticos (logo, favicon)
└── package.json            # Dependencias
```

---

## Configuración Post-Despliegue

### Cambiar contraseña de admin

Accede al panel admin en `https://nexum.tudominio.com` → Iniciar sesión con:
- **Email:** admin@nexum.io
- **Password:** admin123

> **Importante:** Cambia la contraseña inmediatamente después del primer acceso.

### Datos bancarios

Los datos de depósito se configuran desde el panel admin:
- Panel → Configuración → Datos Bancarios
- CLABE por defecto: SANTANDER 0146 1014 0229 4278 94

### SSL / HTTPS

Caddy obtiene y renueva automáticamente los certificados SSL de **Let's Encrypt**.
Solo necesitas un dominio apuntando a tu servidor.

---

## Soporte

- **Email:** soporte@nexum.io
- Desarrollado por **Synkdata**
