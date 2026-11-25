import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MotivoBaja, Movimiento, TipoMovimiento } from '../../model/movimiento';
import { Producto, LoteResumen } from '../../model/producto';
import { ProductoService } from '../../service/producto.service';
import { mensajeError } from '../../utils/mensaje-error';
import { diasVencido } from '../../utils/lotes';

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
  selector: 'app-kardex',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink],
  templateUrl: './kardex.component.html',
  styleUrl: './kardex.component.css'
})
export class KardexComponent implements OnInit {
  producto: Producto | null = null;
  movimientos: Movimiento[] = [];
  desde = '';
  hasta = '';
  cargando = false;
  error = '';

  private id = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productosService: ProductoService
  ) { }

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.cargarProducto();
    this.cargar();
  }

  get saldo(): number {
    if (this.movimientos.length) {
      const ultimo = this.movimientos[this.movimientos.length - 1];
      return ultimo.saldoDespues ?? this.producto?.stock ?? 0;
    }
    return this.producto?.stock ?? 0;
  }

  get bajoMinimo(): boolean {
    return this.producto ? this.saldo < this.producto.stockMinimo : false;
  }

  nombreTipo(tipo: TipoMovimiento): string {
    return TIPOS[tipo] ?? tipo;
  }

  etiquetaMotivo(motivo?: MotivoBaja | null): string {
    return motivo ? MOTIVOS[motivo] ?? motivo : '';
  }

  /** Estado del lote para el chip; vacío si todavía no venció. */
  estadoLote(lote: LoteResumen): string {
    const dias = diasVencido(lote.fechaVencimiento);
    return dias > 0 ? `VENCIDO hace ${dias} ${dias === 1 ? 'día' : 'días'}` : '';
  }

  fechaCorta(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  cargarProducto(): void {
    this.productosService.listar(true).subscribe({
      next: (lista) => this.producto = lista.find(p => p.idProducto === this.id) ?? null,
      error: () => undefined
    });
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.productosService.kardex(this.id, this.desde || undefined, this.hasta || undefined).subscribe({
      next: (filas) => {
        this.movimientos = filas;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo cargar el kárdex.');
      }
    });
  }

  limpiar(): void {
    this.desde = '';
    this.hasta = '';
    this.cargar();
  }

  /** Cada movimiento abre el documento que lo originó. */
  abrible(m: Movimiento): boolean {
    return !!(m.idEntrega || m.idIngreso);
  }

  abrir(m: Movimiento): void {
    if (m.idEntrega) {
      this.router.navigate(['/entregas'], { queryParams: { ver: m.idEntrega } });
      return;
    }
    if (m.idIngreso) {
      this.router.navigate(['/ingresos', m.idIngreso]);
    }
  }
}
