import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alertas } from '../../model/alerta';
import { AlertaService } from '../../service/alerta.service';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
import { ProductoService } from '../../service/producto.service';
import { UsuarioService } from '../../service/usuario.service';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css'
})
export class InicioComponent implements OnInit {
  productos = 0;
  areas = 0;
  usuarios = 0;
  alertas: Alertas = { stockBajo: [], porVencer: [], vencidos: [] };
  cargandoAlertas = true;
  fecha = new Intl.DateTimeFormat('es', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(new Date());

  constructor(
    public auth: AuthService,
    private productosService: ProductoService,
    private areasService: AreaService,
    private usuariosService: UsuarioService,
    private alertaService: AlertaService
  ) { }

  get admin(): boolean {
    return this.auth.esAdmin();
  }

  get nombre(): string {
    const usuario = this.auth.getUsuario() ?? '';
    return usuario.charAt(0).toUpperCase() + usuario.slice(1);
  }

  get totalAlertas(): number {
    return this.alertas.stockBajo.length + this.alertas.porVencer.length + this.alertas.vencidos.length;
  }

  get sinAlertas(): boolean {
    return !this.cargandoAlertas && this.totalAlertas === 0;
  }

  ngOnInit(): void {
    this.productosService.listar().subscribe({
      next: (lista) => this.productos = lista.length,
      error: () => undefined
    });
    this.areasService.listar().subscribe({
      next: (lista) => this.areas = lista.length,
      error: () => undefined
    });
    if (this.admin) {
      this.usuariosService.listar().subscribe({
        next: (lista) => this.usuarios = lista.length,
        error: () => undefined
      });
    }
    this.alertaService.listar().subscribe({
      next: (alertas) => {
        this.alertas = alertas;
        this.cargandoAlertas = false;
      },
      error: () => this.cargandoAlertas = false
    });
  }
}
