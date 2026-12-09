# CanchAPP

Reservas y torneos de canchas deportivas en Bogotá.

Prototipo funcional desarrollado como proyecto de Ingeniería de Software (Corporación Universitaria Iberoamericana, Facultad de Ingeniería).  
Documentación basada en el informe: *Prototipo Funcional CanchApp: Historias de Usuario, Criterios de Aceptación y Validación* (Noviembre de 2026).

---

## 📖 Descripción general

CanchApp es una aplicación web móvil para reservar canchas deportivas, unirse a partidos abiertos e inscribirse en torneos en Bogotá.  
El sistema tiene dos roles:

- **Deportista:** busca canchas, reserva horarios, se une a partidos abiertos y se inscribe en torneos (puede actuar como capitán de equipo).
- **Administrador de club:** registra sus canchas, horarios y tarifas, y crea torneos.

El prototipo funcional original fue construido en Lovable con interfaz en modo oscuro y barra de navegación inferior con cuatro pestañas: **Inicio**, **Explorar**, **Reservas** y **Perfil**.

### Épicas del proyecto

| ID | Épica | Propósito | Historias |
|----|-------|-----------|-----------|
| E1 | Autenticación y cuenta | Que cada usuario cree su cuenta e ingrese de forma segura. | HU-01 a HU-06 |
| E2 | Exploración y búsqueda | Encontrar canchas por disciplina, texto o cercanía. | HU-07 a HU-09 |
| E3 | Gestión de reservas | Reservar horarios y administrar las reservas propias. | HU-10 y HU-11 |
| E4 | Notificaciones | Informar el estado de reservas, pagos y torneos. | HU-12 |
| E5 | Comunidad deportiva | Completar equipos y participar en torneos. | HU-13 y HU-14 |
| E6 | Administración del club | Que el club publique sus canchas y torneos. | HU-15 y HU-16 |

### Módulos del prototipo

| Módulo | Funcionalidades | Épica |
|--------|-----------------|-------|
| Autenticación | Registro, ingreso con correo y contraseña, Google, biometría, recuperación de contraseña, exploración sin cuenta. | E1 |
| Explorar | Catálogo de 10 disciplinas, buscador por sede/barrio/ciudad, ordenamiento por cercanía GPS. | E2 |
| Reservas | Consulta de disponibilidad, reserva de horarios, consulta y cancelación de reservas. | E3 |
| Notificaciones | Alertas de reservas confirmadas, pagos pendientes, promociones y torneos. | E4 |
| Partidos abiertos | Bolsa de jugadores con cupos por partido. | E5 |
| Torneos | Listado de campeonatos con premio, fecha y cupos, e inscripción. | E5 |
| Administración del club | Registro de canchas, horarios y tarifas; creación de torneos. | E6 |

---

## 🏗️ Arquitectura y estructura de carpetas

Este repositorio es un **monorepo Nx** que contiene:

- `apps/front` → **Angular 22** (standalone) — frontend.
- `apps/back` → **NestJS 11 + TypeORM** — backend.

La organización sigue el criterio **feature-based / domain-driven**: cada funcionalidad vive en su propia carpeta junto con sus componentes, servicios, modelos y pruebas. No se agrupa todo por tipo de archivo.

### Frontend — `apps/front/src/app`

```
apps/front/src/app/
├── app.ts                  # componente raíz (ya existente)
├── app.html                # plantilla raíz (ya existente)
├── app.css                 # estilos globales (ya existente)
├── app.config.ts           # configuración de Angular (providers, router, HTTP) (ya existente)
├── app.routes.ts           # rutas con lazy loading por feature (ya existente)
├── app.spec.ts             # prueba del componente raíz (ya existente)
├── nx-welcome.ts           # pantalla de bienvenida Nx (ya existente)
├── core/                   # singletons de toda la app; no depende de features
│   ├── auth/
│   ├── guards/
│   ├── interceptors/
│   ├── services/
│   ├── layout/
│   ├── providers/
│   └── models/
├── shared/                 # código reutilizable sin lógica de negocio
│   ├── components/
│   ├── directives/
│   ├── pipes/
│   ├── models/
│   └── utils/
└── features/               # una carpeta por feature de negocio (aquí van tus dominios)
    └── .gitkeep
```

Convenciones Angular:
- Standalone components, sin NgModules por feature; providers a nivel de feature.
- Lazy loading por ruta (`loadComponent` / `loadChildren`).
- Nombres del CLI: `*.component.ts`, `*.service.ts`, `*.spec.ts`, `*.routes.ts`, `*.guard.ts`, `*.interceptor.ts`, `*.pipe.ts`, `*.directive.ts`, `*.model.ts`.
- Regla de oro: `app → features → shared/core`. `shared` no importa `features`. Sin dependencias circulares.

### Backend — `apps/back/src/app` + `apps/back/test`

```
apps/back/
├── src/
│   └── app/
│       ├── app.module.ts          # ya existente
│       ├── app.controller.ts      # ya existente
│       ├── app.service.ts         # ya existente
│       ├── core/                  # infraestructura app-wide; se importa una vez
│       │   ├── config/
│       │   ├── database/
│       │   ├── auth/
│       │   ├── logger/
│       │   ├── filters/
│       │   └── interceptors/
│       ├── common/                # genéricos reutilizables
│       │   ├── decorators/
│       │   ├── pipes/
│       │   ├── dto/
│       │   ├── types/
│       │   └── utils/
│       ├── modules/               # feature modules por dominio (aquí van tus módulos)
│       │   └── .gitkeep
│       └── integrations/          # clientes externos (SMTP, Stripe, S3, APIs…)
│           └── .gitkeep
└── test/                          # pruebas e2e
    └── .gitkeep
```

Convenciones NestJS:
- Un módulo por dominio (bounded context), no una carpeta por tabla de BD.
- `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.dto.ts`, `*.entity.ts`, `*.spec.ts`, `*.e2e-spec.ts`.
- Exportar el mínimo; los feature modules no importan `Core`.
- DTOs para cada endpoint; `create-*.dto.ts` / `update-*.dto.ts`.
- Tests co-locados junto al archivo (`*.spec.ts`); e2e en `test/`.
- TypeORM: entidades separadas de DTOs; migraciones versionadas; no exponer entidades como respuesta directa.

### Capa de monorepo Nx (recomendada siguiente paso)

Mantener `apps/front` y `apps/back` finas y extraer lógica compartida a `libs/`:

```
apps/
├── front/                           # app Angular (thin)
└── back/                            # app NestJS (thin)
libs/
├── shared/
│   ├── ui/                          # componentes UI compartidos
│   ├── util/                        # funciones puras
│   ├── models/                      # tipos
│   └── api-interface/               # DTOs/contratos compartidos FE+B
├── front/
│   ├── feature-users/               # @org/front-feature-users
│   ├── feature-dashboard/
│   └── data-access-users/           # llamadas API Angular
├── back/
│   ├── feature-users/               # módulo NestJS reutilizable
│   └── data-access-users/           # acceso a datos TypeORM
└── contracts/                       # alias de shared/api-interface
```

---

## 🚀 Requisitos previos

- Node.js (versión LTS recomendada)
- npm (viene con Node.js)

---

## ⚙️ Instalación y configuración

Desde la raíz del repositorio (`D:\CanchAPP\CanchAPP`):

### 1. Instalar dependencias

```bash
npm install
```

### 2. Verificar que Nx está disponible

```bash
npx nx --version
```

### 3. Listar proyectos del workspace

```bash
npx nx show projects
```

Deberías ver proyectos como `front` y `back`.

### 4. Variables de entorno (si aplica)

Crea los archivos de entorno necesarios para cada aplicación según tu configuración local. Los proyectos ya incluyen `environment`/`environment.prod` en Angular y configuración de NestJS en `apps/back`.

---

## ▶️ Cómo ejecutar los comandos

### Frontend (Angular)

Desde la raíz:

```bash
npm run front
# o equivalentemente
npx nx serve front
```

La app se levanta en modo desarrollo con recarga en caliente. Normalmente en `http://localhost:4200`.

### Backend (NestJS)

Desde la raíz:

```bash
npm run back
# o equivalentemente
npx nx serve back
```

La API se levanta en modo desarrollo. Normalmente en `http://localhost:3333` (según configuración de NestJS).

### Otros comandos útiles de Nx

```bash
# Ejecutar pruebas de todos los proyectos
npx nx run-many -t test

# Lint de todos los proyectos
npx nx run-many -t lint

# Build de todos los proyectos
npx nx run-many -t build

# Formatear código con Prettier
npx nx format --fix

# Ver tareas disponibles para un proyecto
npx nx show project front
npx nx show project back
```

### Despliegue

El backend se despliega en **Render** y el frontend en **Vercel**, ambos desde la
rama **`stg`**. La guía completa (comandos, variables de entorno, CORS, health
check y pantalla de carga) está en [`DEPLOYMENT.md`](./DEPLOYMENT.md).

---

## 🧪 Historias de usuario y criterios de aceptación

El informe del proyecto define 16 historias de usuario agrupadas en 6 épicas, con sus criterios de aceptación verificables. A continuación se resumen las historias y sus reglas principales.

### E1 — Autenticación y cuenta

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-01 | Registro de usuario con nombre, correo y contraseña. | RF1 |
| HU-02 | Inicio de sesión con correo y contraseña. | RF1 |
| HU-03 | Ingreso con Google (cuenta federada). | RF1 |
| HU-04 | Ingreso rápido con biometría (huella o facial). | RF1 |
| HU-05 | Recuperación de contraseña por correo. | F1 |
| HU-06 | Explorar sin cuenta (visitante). | F3 |

**Reglas comunes de formularios:** campos obligatorios marcados cuando están vacíos; correo con formato válido; contraseñas alfanuméricas de 8 a 16 caracteres (al menos una letra y un número); no se admite información duplicada; cada operación termina con mensaje de confirmación o error.

**Ejemplo de criterios (HU-01 Registro):**
- CA-01.1: Campos obligatorios; si está vacío, mensaje «Este campo es obligatorio».
- CA-01.2: Nombre solo letras y espacios, 3 a 60 caracteres.
- CA-01.3: Correo válido (`usuario@dominio.com`); si no, «Ingresa un correo electrónico válido».
- CA-01.4: Contraseña alfanumérica, 8 a 16 caracteres, letra y número.
- CA-01.5: Confirmación coincide con la contraseña.
- CA-01.6: No se puede registrar un correo ya existente.
- CA-01.7: Datos válidos → cuenta creada, mensaje «¡Cuenta creada con éxito!», pantalla de inicio.

### E2 — Exploración y búsqueda

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-07 | Catálogo de 10 disciplinas (Tenis, Pádel, Fútbol, Squash, Voleibol, Vóley playa, Simulador de golf, Bolirana, Yoga, Ping pong). | F3 |
| HU-08 | Búsqueda por sede, barrio o ciudad. | F4 |
| HU-09 | Canchas cercanas por GPS con distancia en kilómetros. | F4 |

### E3 — Gestión de reservas

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-10 | Reservar un horario disponible de una cancha. | F7 |
| HU-11 | Consultar y cancelar reservas propias. | F7 |

**Ejemplo de criterios (HU-10):**
- CA-10.1: Solo franjas disponibles; ocupadas deshabilitadas.
- CA-10.2: Fecha y franja obligatorias; no fechas pasadas.
- CA-10.3: Una cancha no puede tener dos reservas en la misma franja.
- CA-10.4: Resumen antes de confirmar (sede, cancha, fecha, hora, valor).
- CA-10.5: Al confirmar, mensaje «¡Reserva confirmada!» y aparece en pestaña Reservas.

### E4 — Notificaciones

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-12 | Centro de notificaciones con estado de reservas y pagos. | F2 |

### E5 — Comunidad deportiva

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-13 | Unirse a un partido abierto con cupos disponibles. | F5 |
| HU-14 | Inscribirse en un torneo (premio, fecha, cupos). | F6 |

### E6 — Administración del club

| ID | Historia | Requerimiento funcional |
|----|----------|-------------------------|
| HU-15 | Registrar canchas, horarios y tarifas. | F8 |
| HU-16 | Crear torneos con premio, fecha y cupos. | F6 |

---

## 📊 Resultados de validación del prototipo

Del informe del proyecto (63 criterios de aceptación definidos):

| Estado | Cantidad |
|--------|----------|
| Cumple | 9 |
| No cumple | 1 |
| Requiere ajuste | 1 |
| Por validar | 52 |
| **Total** | **63** |

**Ajustes identificados:**
1. Recuperación de contraseña (CA-05.1): falta el enlace «¿Olvidaste tu contraseña?» en la pantalla de ingreso.
2. Alerta de pago pendiente (CA-12.1): se debe usar icono/alerta amarilla, no un icono de tarjeta.
3. Mensajes de validación: capturar mensajes de error y confirmación de registro, ingreso, reservas y formularios del administrador.

---

## 🔗 Enlaces del prototipo funcional (Lovable)

- Prototipo: https://lovable.dev/projects/dddda16a-ca27-4511-b524-919cbae11fa0  
- Video del recorrido completo: https://youtu.be/L4ol7n5PoIY

---

## 📚 Referencias del proyecto

- Cámara de Comercio de Bogotá & IDRD. (2024). Iniciativa Clúster del Deporte y la Recreación de Bogotá y Cundinamarca: Caracterización del ecosistema deportivo y empresarial. Alcaldía Mayor de Bogotá.
- Gual Ortí, J. (2016). Fundamentos del modelado y prototipado virtual en el diseño de productos. Universitat Jaume I.
- Suárez, E. C. (2017). Prototipo, Contexto e Ingeniería del Software. Estudios de Postgrado, en Sistemas de Información, 2-20.
- Lovable. (2026). Lovable [Software]. https://lovable.dev

---

## ✅ Próximos pasos recomendados

1. Poblar `apps/front/src/app/features/` con los dominios del proyecto (autenticación, explorar, reservas, notificaciones, partidos abiertos, torneos, administración del club).
2. Poblar `apps/back/src/app/modules/` con los módulos NestJS correspondientes.
3. Extraer código compartido a `libs/shared/api-interface` (DTOs y tipos compartidos entre frontend y backend).
4. Generar librerías con Nx: `npx nx g @nx/angular:lib`, `npx nx g @nx/nest:lib`, `npx nx g @nx/js:lib` (usar siempre `--no-interactive` y `--dry-run` primero).
5. Ejecutar `npx nx run-many -t build,lint,test` para verificar el workspace.
