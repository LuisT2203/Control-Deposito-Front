import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { AuthService } from './service/auth.service';

interface Seccion {
  label: string;
  ruta: string;
  icono: string;
  /** Solo para ADMIN. */
  admin?: boolean;
  /** Acceso que lleva a una pantalla existente, sin resaltarse solo. */
  alias?: boolean;
  /** Se oculta en la demo: los usuarios son fijos. */
  soloFueraDeDemo?: boolean;
}

interface Grupo {
  titulo: string;
  secciones: Seccion[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {

  /** Los seis accesos de la barra, como en el prototipo. */
  readonly principales: Seccion[] = [
    { label: 'Inicio', ruta: '/inicio', icono: 'casa' },
    { label: 'Productos', ruta: '/productos', icono: 'caja' },
    { label: 'Áreas', ruta: '/areas', icono: 'edificio' },
    { label: 'Entrega de área', ruta: '/entregas/nueva', icono: 'salida' },
    { label: 'Al personal', ruta: '/entregas/personal', icono: 'usuarios' },
    { label: 'Historial', ruta: '/entregas', icono: 'lista' }
  ];

  private readonly grupos: Grupo[] = [
    { titulo: 'Depósito', secciones: this.principales },
    {
      titulo: 'Registrar',
      secciones: [
        { label: 'Ingreso', ruta: '/ingresos', icono: 'entrada', admin: true },
        { label: 'Devolución', ruta: '/devoluciones', icono: 'retorno' },
        { label: 'Baja', ruta: '/bajas', icono: 'baja' },
        { label: 'Ajuste', ruta: '/ajustes', icono: 'ajuste', admin: true }
      ]
    },
    {
      titulo: 'Consultar',
      secciones: [
        { label: 'Kárdex', ruta: '/productos', icono: 'kardex', alias: true },
        { label: 'Períodos', ruta: '/periodos', icono: 'calendario' },
        { label: 'Consolidado', ruta: '/consolidado', icono: 'grafico', admin: true },
        { label: 'Inventario inicial', ruta: '/inventario-inicial', icono: 'entrada', admin: true },
        { label: 'Usuarios', ruta: '/usuarios', icono: 'usuarios', admin: true, soloFueraDeDemo: true },
        { label: 'Cambiar clave', ruta: '/clave', icono: 'llave', soloFueraDeDemo: true }
      ]
    }
  ];

  menuAbierto = false;

  @ViewChild('cerrarHoja') private cerrarHoja?: ElementRef<HTMLButtonElement>;
  @ViewChild('botonMenu') private botonMenu?: ElementRef<HTMLButtonElement>;

  constructor(public auth: AuthService, private router: Router) { }

  get dentro(): boolean {
    return this.auth.isLoggedIn();
  }

  /** En la demo la cuenta es compartida: sin administración de usuarios ni claves. */
  get demo(): boolean {
    return environment.DEMO;
  }

  /** El login va a pantalla completa: sin el ancho de lectura del resto. */
  get esLogin(): boolean {
    return this.router.url.startsWith('/login');
  }

  get nombre(): string {
    const usuario = this.auth.getUsuario() ?? '';
    return usuario.charAt(0).toUpperCase() + usuario.slice(1);
  }

  get gruposVisibles(): Grupo[] {
    return this.grupos
      .map(grupo => ({
        titulo: grupo.titulo,
        secciones: grupo.secciones.filter(seccion =>
          (!seccion.admin || this.auth.esAdmin())
          && (!seccion.soloFueraDeDemo || !environment.DEMO))
      }))
      .filter(grupo => grupo.secciones.length > 0);
  }

  /** Marca la sección actual; `/entregas` no se marca en «Entrega de área». */
  esActiva(ruta: string): boolean {
    const url = this.router.url.split('?')[0];
    if (ruta === '/entregas') {
      return url === '/entregas';
    }
    return url === ruta || url.startsWith(ruta + '/');
  }

  abrirMenu(): void {
    this.menuAbierto = true;
    document.body.style.overflow = 'hidden';
    setTimeout(() => this.cerrarHoja?.nativeElement.focus());
  }

  cerrarMenu(): void {
    if (!this.menuAbierto) {
      return;
    }
    this.menuAbierto = false;
    document.body.style.overflow = '';
    setTimeout(() => this.botonMenu?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    this.cerrarMenu();
  }

  salir(): void {
    this.cerrarMenu();
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
