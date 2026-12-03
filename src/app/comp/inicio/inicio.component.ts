import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Alertas } from '../../model/alerta';
import { Movimiento, MotivoBaja, TipoMovimiento } from '../../model/movimiento';
import { AlertaService } from '../../service/alerta.service';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
import { MovimientoService } from '../../service/movimiento.service';
import { ProductoService } from '../../service/producto.service';
import { UsuarioService } from '../../service/usuario.service';

const TIPOS: Record<TipoMovimiento, string> = {
  INGRESO: 'Ingreso',
  ENTREGA: 'Entrega',
  DEVOLUCION: 'Devolución',
  BAJA: 'Baja',
  AJUSTE_MAS: 'Ajuste que suma',
  AJUSTE_MENOS: 'Ajuste que resta'
};

const MOTIVOS: Record<MotivoBaja, string> = {
  VENCIMIENTO: 'vencido',
  DANO: 'roto',
  PRODUCTO_TERMINADO: 'producto terminado',
  OTRO: 'otro'
};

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
  ultimos: Movimiento[] = [];
  cargandoAlertas = true;
  cargandoMovimientos = true;
  fecha = new Intl.DateTimeFormat('es', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(new Date());

  constructor(
    public auth: AuthService,
    private productosService: ProductoService,
    private areasService: AreaService,
    private usuariosService: UsuarioService,
    private alertaService: AlertaService,
    private movimientoService: MovimientoService
  ) { }

  get admin(): boolean {
    return this.auth.esAdmin();
  }

  /** En la demo no se administran usuarios. */
  get demo(): boolean {
    return environment.DEMO;
  }

  get nombre(): string {
    const usuario = this.auth.getUsuario() ?? '';
    return usuario.charAt(0).toUpperCase() + usuario.slice(1);
  }

  nombreTipo(tipo: TipoMovimiento): string {
    return TIPOS[tipo] ?? tipo;
  }

  etiquetaMotivo(motivo: MotivoBaja): string {
    return MOTIVOS[motivo] ?? motivo;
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
    this.movimientoService.ultimos(5).subscribe({
      next: (movimientos) => {
        this.ultimos = movimientos;
        this.cargandoMovimientos = false;
      },
      error: () => this.cargandoMovimientos = false
    });
  }
}
