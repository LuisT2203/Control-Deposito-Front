import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { ToastService } from './service/toast.service';
import { mensajeError } from './utils/mensaje-error';

/**
 * Avisa por toast cuando una operación que escribe falla. Las lecturas (GET)
 * ya muestran su error inline y no necesitan un aviso emergente. El 401 lo
 * maneja el interceptor de sesión y el login tiene su propio mensaje.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const esSesion = req.url.includes('/api/usuario/login') || req.url.includes('/api/usuario/refresh');

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (req.method !== 'GET' && !esSesion && error.status !== 401) {
        toast.error(mensajeError(error, 'No se pudo completar la operación.'));
      }
      return throwError(() => error);
    })
  );
};
