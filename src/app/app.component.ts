import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { ToastComponent } from './comp/toast/toast.component';
import { AuthService } from './service/auth.service';

interface Seccion {
  label: string;
  ruta: string;
  /** Solo para ADMIN. */
  admin?: boolean;
  /** Acceso que lleva a una pantalla existente, sin resaltarse solo. */
  alias?: boolean;
}

interface Grupo {
  titulo: string;
  secciones: Seccion[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, ToastComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {

  /** Los seis accesos de la barra, como en el prototipo. */
  readonly principales: Seccion[] = [
    { label: 'Inicio', ruta: '/inicio' },
    { label: 'Productos', ruta: '/productos' },
    { label: 'Áreas', ruta: '/areas' },
    { label: 'Entrega de área', ruta: '/entregas/nueva' },
    { label: 'Al personal', ruta: '/entregas/personal' },
    { label: 'Historial', ruta: '/entregas' }
  ];

  private readonly grupos: Grupo[] = [
    { titulo: 'Depósito', secciones: this.principales },
    {
      titulo: 'Registrar',
      secciones: [
        { label: 'Ingreso', ruta: '/ingresos', admin: true },
        { label: 'Devolución', ruta: '/entregas', alias: true },
        { label: 'Baja', ruta: '/bajas' },
        { label: 'Ajuste', ruta: '/ajustes', admin: true }
      ]
    },
    {
      titulo: 'Consultar',
      secciones: [
        { label: 'Kárdex', ruta: '/productos', alias: true },
        { label: 'Períodos', ruta: '/periodos' },
        { label: 'Consolidado', ruta: '/consolidado', admin: true },
        { label: 'Inventario inicial', ruta: '/inventario-inicial', admin: true },
        { label: 'Usuarios', ruta: '/usuarios', admin: true },
        { label: 'Cambiar clave', ruta: '/clave' }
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

  get nombre(): string {
    const usuario = this.auth.getUsuario() ?? '';
    return usuario.charAt(0).toUpperCase() + usuario.slice(1);
  }

  get gruposVisibles(): Grupo[] {
    return this.grupos
      .map(grupo => ({
        titulo: grupo.titulo,
        secciones: grupo.secciones.filter(seccion => !seccion.admin || this.auth.esAdmin())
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
