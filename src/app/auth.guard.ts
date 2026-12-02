import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../environments/environment';
import { AuthService } from './service/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }
  // En la demo no se fuerza el cambio de clave: es un acceso compartido.
  if (!environment.DEMO && auth.debeCambiarClave() && !state.url.startsWith('/clave')) {
    router.navigate(['/clave']);
    return false;
  }
  return true;
};
