# Depósito del colegio · Web

Front del inventario del depósito de limpieza. Angular 17 standalone, sin librería de componentes salvo `@ng-select/ng-select` para los selectores con búsqueda.

## Pantallas

| Ruta | Qué hace | Rol |
|---|---|---|
| `/login` | Entrada con usuario y clave | público |
| `/inicio` | Alertas, accesos y últimos movimientos | ambos |
| `/productos` · `/productos/:id/kardex` | Catálogo con lotes y kárdex | ambos |
| `/productos/importar` | Alta de productos por Excel | ADMIN |
| `/areas` · `/areas/:id/editar` | Áreas y personal; edición aparte con multi-select | ambos / ADMIN |
| `/entregas` | Historial con total y detalle por línea | ambos |
| `/entregas/nueva` · `/entregas/personal` | Entrega de área y al personal | ambos |
| `/devoluciones` | Devolución desde una entrega (también «devolver y descartar») | ambos |
| `/bajas` · `/ajustes` | Baja con motivo; ajuste con observación | ambos / ADMIN |
| `/ingresos` · `/ingresos/:id` | Compra con lote y vencimiento | ADMIN |
| `/periodos` · `/consolidado` | Períodos por área y consolidado mensual | ambos / ADMIN |
| `/inventario-inicial` | Conteo de apertura desde Excel | ADMIN |
| `/usuarios` | Alta, estado y clave | ADMIN |

## Desarrollo

Requiere la API en `http://localhost:8081`.

```powershell
npm install
npx ng serve --port 4201
```

Abrir `http://localhost:4201`. La URL de la API sale de `src/environments/environment.ts`.

## Build

```powershell
npx ng build --configuration production
```

La salida queda en `dist/deposito-web/browser`.

## Docker

El `Dockerfile` compila en modo producción y sirve con Nginx. `API_URL` se inyecta como argumento de build y reemplaza `__API_URL__` en `environment.production.ts`:

```powershell
docker build --build-arg API_URL=https://api.mi-dominio -t deposito-web .
```

`nginx.conf` sirve la SPA con fallback a `index.html` y agrega cabeceras de seguridad (CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`).

## Sesión

- El token y el refresco viven en `localStorage` (`inv_token`, `inv_refresh`, `inv_usuario`).
- El interceptor agrega `Authorization: Bearer` y renueva el token una sola vez aunque lleguen varios 401 a la vez.
- Solo cierra la sesión ante 401, no ante cualquier error.

## Estructura

```
src/app/
  comp/        pantallas standalone
  model/       interfaces del dominio
  service/     HTTP y estado de sesión
  utils/       mensajes de error
```

## Notas

- Las cantidades suben de a 1; los costos quedan con dos decimales.
- La tipografía usa la misma pila que el prototipo (Segoe UI en Windows).
- No hay pruebas unitarias del front todavía; la verificación es por recorrido y capturas.
