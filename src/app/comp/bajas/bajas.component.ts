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
import { primerVencimiento } from '../../utils/lotes';

/**
 * Baja con motivo (ECUS-06). Descuenta stock y deja el motivo en el kárdex. Si
 * el producto está en un área, primero hay que devolverlo: la devolución y el
 * descarte se hacen juntos desde el historial de entregas (D38, D39).
 */
@Component({
  selector: 'app-bajas',
  standalone: true,
  imports: [FormsModule, RouterLink, NgSelectModule],
  templateUrl: './bajas.component.html',
  styleUrl: './bajas.component.css'
})
export class BajasComponent implements OnInit {

  productos: Producto[] = [];
  /** Los marcados para descontar al terminar el envase (RN18). */
  productosTerminados: Producto[] = [];
  lotes: LoteDisponible[] = [];
  idVencePrimero: number | null = null;
  cargandoLotes = false;
  guardando = false;
  error = '';

  motivos = [
    { valor: 'VENCIMIENTO', etiqueta: 'Vencido' },
    { valor: 'DANO', etiqueta: 'Roto o dañado' },
    { valor: 'PRODUCTO_TERMINADO', etiqueta: 'Producto terminado' },
    { valor: 'OTRO', etiqueta: 'Otro' }
  ];

  form = {
    idProducto: null as number | null,
    idLote: null as number | null,
    cantidad: 1 as number | null,
    motivo: 'VENCIMIENTO',
    observacion: ''
  };

  constructor(
    private productosService: ProductoService,
    private movimientoEspecial: MovimientoEspecialService,
    private toast: ToastService
  ) { }

  ngOnInit(): void {
    this.productosService.listar(false).subscribe({
      next: (lista) => {
        this.productos = lista.filter(p => p.activo);
        this.productosTerminados = this.productos.filter(p => p.descuentaAlTerminar);
      },
      error: (e) => this.error = mensajeError(e, 'No se pudieron cargar los productos.')
    });
  }

  get productoDe(): Producto | undefined {
    return this.productos.find(p => p.idProducto === this.form.idProducto);
  }

  get esProductoTerminado(): boolean {
    return this.form.motivo === 'PRODUCTO_TERMINADO';
  }

  /**
   * Con producto terminado solo se ofrecen los productos marcados. Las dos listas
   * se calculan una vez: ng-select pierde el clic si recibe un array nuevo en cada
   * ciclo.
   */
  get listaProductos(): Producto[] {
    return this.esProductoTerminado ? this.productosTerminados : this.productos;
  }

  productoCambio(): void {
    this.form.idLote = null;
    this.lotes = [];
    this.idVencePrimero = null;
    const id = this.form.idProducto;
    if (!id) {
      return;
    }
    this.cargandoLotes = true;
    this.productosService.lotes(id).subscribe({
      next: (lotes) => {
        this.lotes = lotes.filter(l => !l.vencido || this.form.motivo === 'VENCIMIENTO');
        this.idVencePrimero = primerVencimiento(this.lotes);
        this.form.idLote = this.lotes.length ? this.lotes[0].idLote : null;
        this.cargandoLotes = false;
      },
      error: (e) => {
        this.cargandoLotes = false;
        this.error = mensajeError(e, 'No se pudieron cargar los lotes.');
      }
    });
  }

  /** Cambiar el motivo cambia qué lotes se pueden dar de baja (vencidos o no). */
  motivoCambio(): void {
    if (this.esProductoTerminado) {
      this.form.cantidad = 1;
      if (this.form.idProducto && !this.productoDe?.descuentaAlTerminar) {
        this.form.idProducto = null;
        this.form.idLote = null;
        this.lotes = [];
        this.idVencePrimero = null;
      }
    }
    if (this.form.idProducto) {
      this.productoCambio();
    }
  }

  etiquetaLote(lote: LoteDisponible): string {
    const vence = lote.fechaVencimiento ? `vence ${this.fechaCorta(lote.fechaVencimiento)}` : 'sin venc.';
    return `Lote ${lote.idLote} · ${vence} · ${lote.saldo}`;
  }

  private fechaCorta(iso: string): string {
    const [anio, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${anio.slice(2)}`;
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }
    this.error = '';
    if (!this.form.idProducto) {
      this.error = 'Elegí el producto que se da de baja.';
      return;
    }
    if (!this.form.motivo) {
      this.error = 'El motivo de la baja es obligatorio.';
      return;
    }
    const cantidad = this.esProductoTerminado ? 1 : Number(this.form.cantidad);
    if (!cantidad || cantidad <= 0) {
      this.error = 'La cantidad debe ser mayor que cero.';
      return;
    }

    this.guardando = true;
    this.movimientoEspecial.darDeBaja({
      idProducto: this.form.idProducto,
      idLote: this.form.idLote,
      cantidad,
      motivo: this.form.motivo,
      observacion: this.form.observacion.trim() || null
    }).subscribe({
      next: (resultado) => {
        this.guardando = false;
        this.toast.mostrar(`Baja de ${resultado.producto} registrada`);
        this.form.cantidad = 1;
        this.form.observacion = '';
        this.productoCambio();
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar la baja.');
      }
    });
  }
}
