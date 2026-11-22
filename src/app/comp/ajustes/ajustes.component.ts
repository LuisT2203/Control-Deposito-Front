import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { LoteDisponible } from '../../model/entrega';
import { Producto } from '../../model/producto';
import { MovimientoEspecialService } from '../../service/movimiento-especial.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

type TipoAjuste = 'AJUSTE_MAS' | 'AJUSTE_MENOS';

/**
 * Ajuste de inventario (ECUS-07). Solo la administradora: corrige un conteo
 * sumando o restando, con observación obligatoria y sin tocar el movimiento
 * original (RN01, RN19, RN31).
 */
@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink, NgSelectModule],
  templateUrl: './ajustes.component.html',
  styleUrl: './ajustes.component.css'
})
export class AjustesComponent implements OnInit {

  productos: Producto[] = [];
  lotes: LoteDisponible[] = [];
  cargandoLotes = false;
  guardando = false;
  error = '';

  form = {
    idProducto: null as number | null,
    idLote: null as number | null,
    tipo: 'AJUSTE_MENOS' as TipoAjuste,
    cantidad: 1 as number | null,
    observacion: ''
  };

  constructor(
    private productosService: ProductoService,
    private movimientoEspecial: MovimientoEspecialService,
    private toast: ToastService
  ) { }

  ngOnInit(): void {
    this.cargarProductos();
  }

  get productoDe(): Producto | undefined {
    return this.productos.find(p => p.idProducto === this.form.idProducto);
  }

  get saldoActual(): number {
    return Number(this.productoDe?.stock ?? 0);
  }

  /** Con lotes, el ajuste tiene que decir a cuál va. Sin lotes, va al total. */
  get exigeLote(): boolean {
    return this.lotes.length > 0;
  }

  productoCambio(): void {
    this.form.idLote = null;
    this.lotes = [];
    const id = this.form.idProducto;
    if (!id) {
      return;
    }
    this.cargandoLotes = true;
    // Se piden también los agotados: corregir un lote en cero es válido.
    this.productosService.lotes(id, true).subscribe({
      next: (lotes) => {
        this.lotes = lotes;
        this.cargandoLotes = false;
      },
      error: (e) => {
        this.cargandoLotes = false;
        this.error = mensajeError(e, 'No se pudieron cargar los lotes.');
      }
    });
  }

  etiquetaLote(lote: LoteDisponible): string {
    const vence = lote.fechaVencimiento ? `vence ${lote.fechaVencimiento}` : 'sin vencimiento';
    const unidad = this.productoDe?.unidad ?? '';
    return `Lote ${lote.idLote} · ${vence} · ${lote.saldo} ${unidad}`;
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }
    this.error = '';
    if (!this.form.idProducto) {
      this.error = 'Elegí el producto que se corrige.';
      return;
    }
    const cantidad = Number(this.form.cantidad);
    if (!cantidad || cantidad <= 0) {
      this.error = 'La cantidad debe ser mayor que cero.';
      return;
    }
    const observacion = this.form.observacion.trim();
    if (!observacion) {
      this.error = 'El ajuste necesita una observación: contá qué pasó.';
      return;
    }
    if (this.exigeLote && !this.form.idLote) {
      this.error = 'Elegí el lote al que se aplica el ajuste.';
      return;
    }

    this.guardando = true;
    this.movimientoEspecial.ajustar({
      idProducto: this.form.idProducto,
      idLote: this.form.idLote,
      tipo: this.form.tipo,
      cantidad,
      observacion
    }).subscribe({
      next: (resultado) => {
        this.guardando = false;
        this.toast.mostrar(`Ajuste de ${resultado.producto} registrado`);
        this.form.cantidad = 1;
        this.form.observacion = '';
        this.cargarProductos();
        this.productoCambio();
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar el ajuste.');
      }
    });
  }

  private cargarProductos(): void {
    this.productosService.listar(true).subscribe({
      next: (lista) => this.productos = lista.filter(p => p.activo),
      error: (e) => this.error = mensajeError(e, 'No se pudieron cargar los productos.')
    });
  }
}
