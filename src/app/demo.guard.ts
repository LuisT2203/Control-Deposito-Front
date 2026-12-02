import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../environments/environment';

/**
 * En la demo los usuarios son fijos: ocultamos la administración de cuentas
 * y llevamos al inicio a quien entre por URL directa.
 */
export const demoGuard: CanActivateFn = () => {
  if (!environment.DEMO) {
    return true;
  }
  return inject(Router).createUrlTree(['/inicio']);
};
