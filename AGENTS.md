# CanchAPP — agent instructions

Nx 24 monorepo: Angular 22 frontend (`apps/front`) + NestJS 11 + TypeORM backend (`apps/back`). Package manager: **npm** (`packageManager: npm@10.9.3`).

## Commands (run from repo root)

| Task | Command |
|------|---------|
| Install deps | `npm install` (CI uses `npm ci`) |
| Start frontend | `npm run front` → `nx serve front` (proxies `/api` to `http://localhost:3000` via `apps/front/proxy.conf.json`) |
| Start backend | `npm run back` → `nx serve back` (depends on `build` first) |
| Lint all | `npx nx run-many -t lint` |
| Test all | `npx nx run-many -t test --projects=front,back` (frontend: vitest; backend: vitest) |
| Build all | `npx nx run-many -t build --projects=front,back` |
| Test single project | `npx nx test front` / `npx nx test back` |
| Build single project | `npx nx build front` / `npx nx build back` |
| Format check | `npx nx format:check --base="remotes/origin/main"` |
| Format fix | `npx nx format --fix` |
| Single project | `npx nx <target> front` / `npx nx <target> back` (e.g. `npx nx build back`) |

Backend build output: `dist/apps/back/`. Backend also has `prune-lockfile`, `copy-workspace-modules`, `prune` targets (deployment flow, depend on `build`).

## Architecture notes

- **No `libs/` directory yet.** Apps are thin; shared code should go under `libs/` when added. `tsconfig.base.json` has empty `paths` — no path aliases configured.
- **Frontend** uses standalone Angular components (no NgModules). `tsconfig.app.json` sets `emitDecoratorMetadata: false` (unusual for Angular — do not flip it without testing).
- **Backend** requires `reflect-metadata` and `emitDecoratorMetadata: true`. Uses TypeORM (`@nestjs/typeorm`, `typeorm`).
- **ESLint** enforces module boundaries (`@nx/enforce-module-boundaries`). Respect project tags/dependency constraints if you add libs.
- **Prettier**: `singleQuote: true`.
- **Feature-based structure**: frontend under `apps/front/src/app/{core,shared,features}`; backend under `apps/back/src/app/{core,common,modules,integrations}` + `apps/back/test`.
- **Backend module rule** (verify before creating any new domain module): each domain module lives under `apps/back/src/app/modules/<feature>/` with subfolders `entities/` and `dto/`; controller, service and module file stay at the module root:
  ```
  apps/back/src/app/modules/<feature>/
  ├── entities/<feature>.entity.ts
  ├── dto/create-<feature>.dto.ts
  ├── dto/update-<feature>.dto.ts
  ├── <feature>.controller.ts
  ├── <feature>.service.ts
  └── <feature>.module.ts
  ```
  Register the entity in `<feature>.module.ts` via `TypeOrmModule.forFeature([Entity])`, import the module in `app.module.ts`, and add the entity to `TypeOrmModule.forRoot()` entities array. Do not create loose files in `apps/back/src/app/` or extra nested folders beyond `entities/` and `dto/`.

## CI/CD (`.github/workflows/ci.yml`)

- **Trigger:** push y pull request a `main` y `stg`.
- **Jobs (orden):**
  1. `build`: compila `front` y `back` con `nx run-many -t build --projects=front,back`.
  2. `test`: corre tests unitarios de `front` y `back` con `nx run-many -t test --projects=front,back`. Sube reportes de cobertura como artifact.
  3. `coverage-gate`: **solo en `main` y `stg`**. Valida que todo reporte `coverage-final.json` tenga ≥ 80% de líneas. Si es menor, falla el job y bloquea la subida.
  4. `release`: **solo en `main` y `stg`**. Depende de `coverage-gate`. Indica que la subida/despliegue está autorizada.
- En pull requests o ramas distintas a `main`/`stg` se ejecutan `build` y `test`, pero **no** el coverage gate ni `release`.
- Node 24, `npm ci` en todos los jobs.

## Componentes reutilizables (shared/components)

Cuando se cree un componente reutilizable bajo `apps/front/src/app/shared/components/<nombre>/`, seguir esta estructura obligatoria:

```
shared/components/<nombre>/
├── README.md                      # Explica la función del componente, inputs, outputs y ejemplo de uso
├── <nombre>.component.ts          # Componente standalone Angular 22 (señales input()/model())
├── <nombre>.component.html        # Template
├── <nombre>.component.css         # Estilos scoped
├── <nombre>.component.spec.ts     # Pruebas unitarias (vitest)
├── interfaz/
│   └── <nombre>.interfaz.ts       # Contratos de inputs/outputs y tipos (interfaces + type aliases)
├── consts/
│   └── <nombre>.const.ts          # Valores por defecto, constantes y mapeos (variantes, colores, etc.)
└── services/
    └── <nombre>.service.ts        # Lógica de negocio reutilizable (cómputo de estilos, reglas, etc.)
```

Reglas:
- El componente debe ser **standalone** (`standalone: true`), sin NgModules.
- Usar **señales de Angular 22** (`input()` para entradas, `model()` para salidas bidireccionales).
- La interfaz (`interfaz/*.interfaz.ts`) define los contratos de entrada/salida; el componente la implementa.
- Las constantes (`consts/*.const.ts`) centralizan valores por defecto y mapeos (evitar valores mágicos en el componente).
- El servicio (`services/*.service.ts`) encapsula la lógica recomputable y testeable; se provee en `providers` del componente.
- Prettier `singleQuote: true`.
- Documentar el componente en su propio `README.md` en la raíz de la carpeta.

## Páginas y módulos del front (core/layout/pages y features/)

Cuando se cree una página bajo `apps/front/src/app/core/layout/pages/<nombre>/` o un feature bajo `apps/front/src/app/features/<nombre>/`, seguir esta estructura obligatoria:

```
core/layout/pages/<nombre>/
├── README.md                      # Explica la función de la página, rutas y componentes usados
├── <nombre>.component.ts          # Componente standalone Angular 22 (señales input()/model())
├── <nombre>.component.html        # Template
├── <nombre>.component.css         # Estilos scoped
├── <nombre>.component.spec.ts     # Pruebas unitarias (vitest)
└── (opcional) consts/, services/, interfaz/  # Si la página tiene lógica compleja
```

Reglas:
- La página debe ser **standalone** (`standalone: true`), sin NgModules.
- Usar **señales de Angular 22** (`input()` para entradas, `model()` para salidas bidireccionales).
- Registrar la ruta en `apps/front/src/app/app.routes.ts` con `{ path: '<ruta>', component: <Nombre>Component }`.
- Importar los componentes reutilizables de `shared/components/` directamente en el `imports[]` del componente de página.
- No crear módulos NgModule; todo es standalone.
- Prettier `singleQuote: true`.
- Documentar la página en su propio `README.md` en la raíz de la carpeta.

## Do not include

- Generic npm/Nx/Angular/NestJS tutorials.
- File trees (already documented in `README.md`).
- Speculative setup steps not verified in config.
