export const environment = {
  // Vacío = desarrollo: api-url.ts usa el mismo host (red local).
  // En producción este archivo se reemplaza por environment.production.ts
  // con la URL https del back (ver Dockerfile).
  API_URL: '',
  /** En la demo se compila en true para mostrar el cartel. */
  DEMO: false
};
