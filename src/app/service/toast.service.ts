import { Injectable } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

/**
 * Avisos de la aplicación. Es una fachada sobre ngx-toastr: el resto del
 * código sigue llamando a `mostrar` y acá se decide el tipo y el tiempo.
 */
@Injectable({
  providedIn: 'root'
})
export class ToastService {

  constructor(private toastr: ToastrService) { }

  /** Aviso de operación terminada bien (compatibilidad con las llamadas existentes). */
  mostrar(mensaje: string): void {
    this.toastr.success(mensaje);
  }

  exito(mensaje: string): void {
    this.toastr.success(mensaje);
  }

  error(mensaje: string): void {
    this.toastr.error(mensaje);
  }

  aviso(mensaje: string): void {
    this.toastr.warning(mensaje);
  }
}
