# `<app-loading-screen>` — Pantalla de carga con spinner y progreso simulado

## Propósito

Cubre toda la aplicación mientras se despierta el backend alojado en Render.
Muestra la marca CanchApp, un spinner animado y una barra de progreso simulada
que avanza rápido al inicio y se frena cerca del final. Cuando el health check
del backend responde, la barra se completa al 100 %, se desvanece y emite
`dismissed`.

La barra **no mide progreso real**: es una animación de espera controlada por
`Date.now()`. El estado real lo aporta el input `backendReady`.

## Ubicación

`apps/front/src/app/shared/components/app-loading-screen/`

## Estructura interna

```
app-loading-screen/
├── README.md
├── app-loading-screen.component.ts    # Componente standalone con señales
├── app-loading-screen.component.html  # Spinner, marca y barra
├── app-loading-screen.component.css   # Estilos scoped y animaciones
├── app-loading-screen.component.spec.ts
├── interfaz/
│   └── app-loading-screen.interfaz.ts # Fases y contrato del mensaje
├── consts/
│   └── app-loading-screen.const.ts    # Duraciones, textos y topes
└── services/
    └── app-loading-screen.service.ts  # Cálculo de progreso y mensajes
```

## Inputs

| Input             | Tipo      | Default                             | Descripción                                             |
| ----------------- | --------- | ----------------------------------- | ------------------------------------------------------- |
| `title`           | `string`  | `'Canch'`                           | Primera parte del nombre de la marca                    |
| `highlight`       | `string`  | `'App'`                             | Parte resaltada en lima                                 |
| `message`         | `string`  | `'Estamos encendiendo el servidor'` | Mensaje mientras conecta                                |
| `hint`            | `string`  | Texto de ayuda                      | Aclaración bajo el mensaje                              |
| `minDurationMs`   | `number`  | `5200`                              | Tiempo mínimo visible                                   |
| `softDurationMs`  | `number`  | `6500`                              | Tiempo hasta la meseta de la barra                      |
| `backendReady`    | `boolean` | `false`                             | El health check respondió correctamente                 |
| `startupFinished` | `boolean` | `false`                             | El chequeo terminó (éxito o timeout); dispara la salida |

## Outputs

| Output      | Descripción                                                                      |
| ----------- | -------------------------------------------------------------------------------- |
| `dismissed` | Se emite después del fundido de salida; el contenedor debe retirar el componente |

## Ejemplo de uso

```html
@if (booting()) {
<app-loading-screen
  [backendReady]="backendReady()"
  [startupFinished]="startupFinished()"
  (dismissed)="onLoadingDismissed()"
/>
}
```

```ts
export class App {
  private readonly startup = inject(StartupService);

  protected readonly booting = signal(true);
  protected readonly backendReady = signal(false);
  protected readonly startupFinished = signal(false);

  constructor() {
    void this.startup.whenReady().then((ready) => {
      this.backendReady.set(ready);
      this.startupFinished.set(true);
    });
  }

  protected onLoadingDismissed(): void {
    this.booting.set(false);
  }
}
```

## Comportamiento

1. Monta un intervalo cada `80 ms` y calcula el porcentaje con una curva
   ease-out cúbica (`AppLoadingScreenService.computeFakeProgress`).
2. Cuando `startupFinished` es `true` y ya pasó `minDurationMs`, completa al
   100 %. Si además `backendReady` es `true`, muestra “Servidor listo”.
3. Espera `320 ms`, aplica el fundido de salida (`420 ms`) y emite `dismissed`.
4. Si el backend nunca responde, el servicio de arranque resuelve tras su
   timeout, muestra el mensaje de reintento y la pantalla se retira igualmente
   para no bloquear al usuario.

## Accesibilidad

- `role="progressbar"` con `aria-valuenow`, `aria-valuemin` y `aria-valuemax`.
- El mensaje de estado usa `aria-live="polite"`.
- Respeta `prefers-reduced-motion`: desactiva giros, pulso y brillo.

## Ajustes

Las duraciones, el tope de la barra y los textos viven en
`consts/app-loading-screen.const.ts`. El timeout del backend se configura en
`apps/front/src/app/core/config/consts/startup.const.ts`.
