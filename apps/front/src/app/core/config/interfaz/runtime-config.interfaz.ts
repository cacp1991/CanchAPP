/**
 * Configuración que el frontend lee en tiempo de ejecución.
 * Permite cambiar la URL del backend sin reconstruir el bundle.
 */
export interface RuntimeConfig {
  /** URL base absoluta o relativa de la API (ej. https://api.onrender.com/api). */
  apiBaseUrl: string;
}
