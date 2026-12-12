/**
 * Interfaz y tipos del componente <app-bottom-nav>.
 * Barra inferior persistente con p-badge de notificaciones y rol Admin.
 */

export type AppBottomNavVariant = 'bar' | 'floating';

export interface AppBottomNavInputs {
  /** Ruta activa actual */
  activeRoute: string;
  /** Color de la ruta activa */
  activeColor?: string;
  /** Indica si el usuario es administrador */
  isAdmin?: boolean;
  /** Contador de notificaciones no leídas */
  unreadCount?: number;
  /** Variante visual: barra fija completa o cápsula flotante */
  variant?: AppBottomNavVariant;
}

export interface AppBottomNavOutputs {
  /** Emite la ruta seleccionada al pulsar un ítem */
  routeChange: string;
}

export type AppBottomNavItem = {
  label: string;
  route: string;
  icon: string;
  adminOnly?: boolean;
};
