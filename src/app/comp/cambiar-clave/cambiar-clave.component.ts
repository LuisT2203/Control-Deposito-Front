import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Cambio de clave propio. El servidor lo exige al primer ingreso y después de
 * un reseteo de la administradora (RNF04); también se llega desde el menú.
 */
@Component({
  selector: 'app-cambiar-clave',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './cambiar-clave.component.html',
  styleUrl: './cambiar-clave.component.css'
})
export class CambiarClaveComponent {

  claveActual = '';
  claveNueva = '';
  repetir = '';
  error = '';
  guardando = false;

  constructor(
    public auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) { }

  get obligatorio(): boolean {
    return this.auth.debeCambiarClave();
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }
    this.error = '';
    if (!this.claveActual || !this.claveNueva || !this.repetir) {
      this.error = 'Completá las tres claves.';
      return;
    }
    if (this.claveNueva.length < 10) {
      this.error = 'La clave nueva necesita al menos 10 caracteres.';
      return;
    }
    if (this.claveNueva === this.claveActual) {
      this.error = 'La clave nueva tiene que ser distinta de la actual.';
      return;
    }
    if (this.claveNueva !== this.repetir) {
      this.error = 'La clave nueva y su repetición no coinciden.';
      return;
    }

    this.guardando = true;
    this.auth.cambiarClavePropia(this.claveActual, this.claveNueva).subscribe({
      next: () => {
        this.guardando = false;
        this.toast.mostrar('Clave actualizada');
        this.router.navigate(['/inicio']);
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo cambiar la clave.');
      }
    });
  }
}
