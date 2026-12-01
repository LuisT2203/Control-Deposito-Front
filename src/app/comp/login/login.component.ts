import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  usuario = '';
  clave = '';
  error = '';
  cargando = false;
  /** Solo en la demo: muestra el cartel y las credenciales. */
  demo = String(environment.DEMO) === 'true';

  constructor(private auth: AuthService, private router: Router) {
    if (this.auth.isLoggedIn()) {
      this.router.navigate([this.auth.debeCambiarClave() ? '/clave' : '/inicio']);
    }
  }

  entrar(): void {
    this.error = '';
    if (!this.usuario.trim() || !this.clave) {
      this.error = 'Escribe usuario y clave.';
      return;
    }
    this.cargando = true;
    this.auth.login(this.usuario.trim(), this.clave).subscribe({
      next: () => this.router.navigate([this.auth.debeCambiarClave() ? '/clave' : '/inicio']),
      error: (e: { status?: number }) => {
        this.cargando = false;
        this.error = e?.status === 0
          ? 'No se pudo conectar con el servidor. Revisá que la API esté encendida y en la misma red WiFi.'
          : 'Usuario o clave incorrectos.';
      }
    });
  }
}
