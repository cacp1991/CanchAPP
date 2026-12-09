# Despliegue de CanchApp — Render (back) + Vercel (front)

Esta guía deja el backend NestJS en **Render** y el frontend Angular en
**Vercel**, usando la rama **`stg`** como ambiente de producción en ambos.

```
Vercel  https://<tu-front>.vercel.app   ──►  Render  https://<tu-back>.onrender.com/api
        (Angular estático)                        (NestJS + PostgreSQL/Supabase)
```

Los archivos de infraestructura ya están en el repositorio:

| Archivo                                          | Para qué sirve                                                   |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `render.yaml`                                    | Blueprint del backend (rama `stg`, health check, variables)      |
| `vercel.json`                                    | Build del front, salida `dist/apps/front/browser` y rewrites SPA |
| `.nvmrc`                                         | Node 24 en Render y Vercel                                       |
| `apps/front/scripts/generate-runtime-config.mjs` | Escribe `runtime-config.json` con `API_BASE_URL`                 |
| `apps/front/public/runtime-config.json`          | Valor local por defecto (`/api`)                                 |
| `apps/back/src/app/core/config/cors.config.ts`   | Orígenes permitidos, con soporte de comodines                    |

---

## 1. Backend en Render

### 1.1 Crear el servicio

**Opción recomendada: Blueprint**

1. En Render: **New → Blueprint**.
2. Conecta el repositorio y selecciona la rama **`stg`**.
3. Render detecta `render.yaml` y propone el servicio `canchapp-api`.
4. Completa las variables marcadas con `sync: false` (las de abajo).
5. Aplica el Blueprint.

**Opción manual**

| Campo             | Valor                                       |
| ----------------- | ------------------------------------------- |
| Type              | Web Service                                 |
| Runtime           | Node                                        |
| Branch            | `stg`                                       |
| Root Directory    | _(vacío, raíz del repo)_                    |
| Build Command     | `npm ci --include=dev && npx nx build back` |
| Start Command     | `node dist/apps/back/main.js`               |
| Health Check Path | `/api/health`                               |

El build deja el backend compilado en `dist/apps/back/main.js`. El target de
Nx ya compila con `NODE_ENV=production`.

### 1.2 Variables de entorno del backend

Configúralas en **Render → canchapp-api → Environment**. No subas el archivo
`apps/back/.env` al repositorio.

| Variable           | Ejemplo / valor                                             | Obligatoria       |
| ------------------ | ----------------------------------------------------------- | ----------------- |
| `NODE_ENV`         | `production`                                                | Sí                |
| `DB_HOST`          | `aws-2-us-east-1.pooler.supabase.com`                       | Sí                |
| `DB_PORT`          | `6543`                                                      | Sí                |
| `DB_USERNAME`      | `postgres.<project-ref>`                                    | Sí                |
| `DB_PASSWORD`      | _(contraseña de Supabase)_                                  | Sí                |
| `DB_DATABASE`      | `postgres`                                                  | Sí                |
| `CORS_ORIGINS`     | `https://canchapp.vercel.app,https://canchapp-*.vercel.app` | Sí                |
| `WEBAUTHN_RP_NAME` | `CanchApp`                                                  | Recomendada       |
| `WEBAUTHN_RP_ID`   | `canchapp.vercel.app`                                       | Para passkeys     |
| `WEBAUTHN_ORIGIN`  | `https://canchapp.vercel.app`                               | Para passkeys     |
| `GOOGLE_CLIENT_ID` | `xxxx.apps.googleusercontent.com`                           | Para Google OAuth |
| `SMTP_HOST`        | `smtp.gmail.com`                                            | Para correos      |
| `SMTP_PORT`        | `587`                                                       | Para correos      |
| `SMTP_USER`        | `tu-correo@gmail.com`                                       | Para correos      |
| `SMTP_PASS`        | _(contraseña de aplicación)_                                | Para correos      |
| `SMTP_FROM`        | `CanchApp <tu-correo@gmail.com>`                            | Para correos      |
| `RESEND_API_KEY`   | _(opcional, respaldo HTTPS)_                                | No                |

Notas:

- **No definas `PORT`**: Render lo inyecta y NestJS ya lee `process.env.PORT`.
- `CORS_ORIGINS` acepta varios orígenes separados por coma. El proyecto admite
  `*` para los dominios de preview de Vercel, por ejemplo
  `https://canchapp-*.vercel.app`. No uses `*` solo en producción.
- Si más adelante conectas un dominio propio, agrégalo a `CORS_ORIGINS`,
  `WEBAUTHN_ORIGIN` y a los orígenes autorizados de Google.
- `WEBAUTHN_RP_ID` es solo el dominio, sin `https://` ni rutas. Las passkeys
  quedan ligadas a ese dominio: no funcionan entre `localhost` y producción.
- En producción no actives `SMTP_DEV_FALLBACK`.
- Las variables `JWT_*` no las usa el código actual; no hace falta cargarlas.

### 1.3 Migraciones de base de datos

La base de Supabase ya tiene el esquema aplicado. Para cambios futuros, ejecuta
las migraciones desde tu máquina apuntando a la base de producción:

```bash
npm run typeorm:run
```

Ese script usa `apps/back/.env`. Si tu plan de Render permite **Pre-Deploy
Command**, puedes usar:

```bash
cd apps/back && npm run typeorm:run
```

Las migraciones se ejecutan una sola vez; no las pongas en el build normal.

### 1.4 Verificar el backend

```bash
curl https://<tu-back>.onrender.com/api/health
```

Respuesta esperada:

```json
{
  "status": "ok",
  "service": "canchapp-back",
  "uptimeSeconds": 12,
  "timestamp": "2026-12-06T00:00:00.000Z"
}
```

Prueba CORS con el dominio del front:

```bash
curl -i -H "Origin: https://canchapp.vercel.app" \
  https://<tu-back>.onrender.com/api/health
```

Debe incluir `access-control-allow-origin: https://canchapp.vercel.app`.

---

## 2. Frontend en Vercel

### 2.1 Crear el proyecto

1. En Vercel: **Add New → Project** e importa el repositorio.
2. **Root Directory**: déjalo vacío (raíz del monorepo). El `vercel.json` de la
   raíz es el que define build y salida.
3. **Framework Preset**: `Other`.
4. **Build Command**:
   ```bash
   npx nx build front --configuration=production && node apps/front/scripts/generate-runtime-config.mjs
   ```
5. **Output Directory**: `dist/apps/front/browser`.
6. **Install Command**: `npm ci --include=dev`.
7. En **Settings → Git → Production Branch**, selecciona **`stg`**.
8. En **Settings → General → Node.js Version**, elige **24.x** (o deja que tome
   `.nvmrc`).

Vercel aplica el rewrite de SPA (`vercel.json`) para que rutas como
`/reservas` o `/admin` funcionen al recargar. Los archivos reales (JS, CSS,
imágenes, `runtime-config.json`) se sirven antes del rewrite.

### 2.2 Variable de entorno del frontend

En **Vercel → Project → Settings → Environment Variables**:

| Variable       | Valor                                | Environments                      |
| -------------- | ------------------------------------ | --------------------------------- |
| `API_BASE_URL` | `https://<tu-back>.onrender.com/api` | Production (y Preview si quieres) |

La URL debe terminar en `/api` y **no** llevar `/health`.

El build ejecuta `generate-runtime-config.mjs`, que escribe
`dist/apps/front/browser/runtime-config.json`:

```json
{
  "apiBaseUrl": "https://<tu-back>.onrender.com/api"
}
```

El frontend lee ese archivo al arrancar (antes de crear la app) y lo usa como
`API_BASE_URL`. Si cambias la URL del backend, basta con actualizar la variable
y volver a desplegar; no hay que reconstruir el código.

En local no se ejecuta ese script: se usa
`apps/front/public/runtime-config.json` con `/api` y el proxy de
`apps/front/proxy.conf.json` hacia `http://localhost:3000`.

### 2.3 Desplegar

- **Automático:** haz merge/push a `stg`. Vercel y Render redespliegan solos.
- **Manual (Vercel CLI):**
  ```bash
  npx vercel link
  npx vercel --prod
  ```

Verifica:

```bash
curl https://<tu-front>.vercel.app/runtime-config.json
```

Debe devolver la URL de Render. Si el archivo no existe o la variable falta, el
build falla a propósito para no publicar un front apuntando al backend
equivocado.

---

## 3. Cómo se conectan front y back

```
Navegador
  │  GET https://<tu-front>.vercel.app/runtime-config.json
  │  → { "apiBaseUrl": "https://<tu-back>.onrender.com/api" }
  │
  ├─ GET https://<tu-back>.onrender.com/api/health   (pantalla de carga)
  └─ GET https://<tu-back>.onrender.com/api/...      (resto de la app)
```

- El backend permite el origen del front mediante `CORS_ORIGINS`.
- La pantalla de carga (`app-loading-screen`) se muestra a pantalla completa,
  consulta `/api/health` y espera hasta **60 s** a que Render despierte.
- Mientras espera, el guard `backendReadyGuard` retrasa la activación de las
  rutas para que el login no dispare peticiones contra un backend dormido.
- Si el backend no responde en 60 s, la app entra igualmente y muestra su
  estado normal para que el usuario pueda reintentar.

### Ajustar la espera

| Qué                                     | Archivo                                                                                      |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Timeout y frecuencia del health check   | `apps/front/src/app/core/config/consts/startup.const.ts`                                     |
| Duración mínima y velocidad de la barra | `apps/front/src/app/shared/components/app-loading-screen/consts/app-loading-screen.const.ts` |

---

## 4. Checklist de primera puesta en marcha

1. [ ] Render: servicio creado desde `stg`, health check `/api/health` en verde.
2. [ ] Render: variables `DB_*`, `CORS_ORIGINS`, `WEBAUTHN_*`, `GOOGLE_CLIENT_ID`
       y SMTP cargadas.
3. [ ] Supabase: migraciones aplicadas (`npm run typeorm:run` si hace falta).
4. [ ] Google Cloud Console: dominio de Vercel agregado en **Authorized
       JavaScript origins** (`https://<tu-front>.vercel.app`).
5. [ ] Vercel: Production Branch = `stg`; `API_BASE_URL` apunta a Render.
6. [ ] `https://<tu-back>.onrender.com/api/health` responde 200.
7. [ ] `https://<tu-front>.vercel.app/runtime-config.json` devuelve la URL
       correcta.
8. [ ] Al abrir el front aparece la pantalla de carga y luego el login.
9. [ ] Recargar `/reservas` o `/admin` no devuelve 404 (rewrite SPA).
10. [ ] En DevTools → Network, las peticiones al backend llevan
        `Access-Control-Allow-Origin`.

---

## 5. Notas de Render Free

El plan gratuito de Render suspende el servicio tras un periodo de inactividad.
El primer acceso puede tardar entre 30 y 60 segundos; por eso existe la pantalla
de carga y el timeout de 60 s. Si necesitas respuesta inmediata, Render ofrece
planes con la instancia siempre activa.

El frontend en Vercel es estático y no se suspende.
