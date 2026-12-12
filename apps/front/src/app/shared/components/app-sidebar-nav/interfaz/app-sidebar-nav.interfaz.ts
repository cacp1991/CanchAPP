/**
 * Contratos de entrada/salida y estructura de ítems del componente <app-sidebar-nav>.
 */

export interface AppSidebarNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  adminOnly?: boolean;
}

export interface AppSidebarNavInputs {
  /** Ruta actualmente activa para resaltar el ítem */
  activeRoute: string;
  /** Subtítulo bajo la marca CanchApp */
  subtitle?: string;
  /** Ítems del menú lateral */
  items?: AppSidebarNavItem[];
  /** Si es true, solo muestra el menú cuando hay una sesión iniciada */
  requireAuth?: boolean;
  /** Muestra un skeleton animado mientras carga la sección */
  loading?: boolean;
  /** Cantidad de ítems skeleton a mostrar */
  skeletonCount?: number;
}

export interface AppSidebarNavOutputs {
  /** Emite la ruta seleccionada cuando se hace clic en un ítem */
  routeSelected: string;
}
