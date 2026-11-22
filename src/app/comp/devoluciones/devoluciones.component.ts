import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Entrega, EntregaResumen, MovimientoEntrega } from '../../model/entrega';
import { Persona } from '../../model/persona';
import { EntregaService } from '../../service/entrega.service';
import { MovimientoEspecialService } from '../../service/movimiento-especial.service';
import { PersonaService } from '../../service/persona.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Devolución desde una entrega (ECUS-05, D18, D39). Se elige la entrega, la
 * línea y la cantidad; si el producto está roto, la misma acción devuelve y da
 * de baja con motivo «Daño».
 */
@Component({
  selector: 'app-devoluciones',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './devoluciones.component.html',
  styleUrl: './devoluciones.component.css'
})
export class DevolucionesComponent implements OnInit {

  entregas: EntregaResumen[] = [];
  personas: Persona[] = [];
  filtroPersona: number | null = null;
  busqueda = '';

  seleccionada: number | null = null;
  detalle: Entrega | null = null;
  linea: MovimientoEntrega | null = null;
  cantidad: number | null = null;
  observacion = '';
  descartar = false;

  cargandoEntregas = true;
  cargandoDetalle = false;
  guardando = false;
  error = '';

  constructor(
    private entregaService: EntregaService,
    private movimientoEspecial: MovimientoEspecialService,
    private personasService: PersonaService,
    private toast: ToastService,
    private route: ActivatedRoute
  ) { }

  get visibles(): EntregaResumen[] {
    const texto = this.busqueda.trim().toLowerCase();
    return this.entregas
      .filter(entrega => !this.filtroPersona || entrega.idPersona === this.filtroPersona)
      .filter(entrega => !texto
        || String(entrega.idEntrega).includes(texto)
        || entrega.receptor.toLowerCase().includes(texto))
      .slice(0, 10);
  }

  get disponible(): number {
    return Number(this.linea?.cantidadDisponible ?? this.linea?.cantidad ?? 0);
  }

  ngOnInit(): void {
    this.personasService.listar().subscribe({
      next: (lista) => this.personas = lista,
      error: () => undefined
    });
    // Llega desde el historial con ?entrega=N: se abre esa entrega directamente.
    const pedida = Number(this.route.snapshot.queryParamMap.get('entrega'));
    if (pedida) {
      this.entregaPendiente = pedida;
    }
    this.cargarEntregas();
  }

  /** Entrega que se abre apenas termina de llegar la lista. */
  private entregaPendiente: number | null = null;

  cargarEntregas(): void {
    this.cargandoEntregas = true;
    this.entregaService.listar({ desde: '2020-01-01' }).subscribe({
      next: (lista) => {
        this.entregas = lista;
        this.cargandoEntregas = false;
        if (this.entregaPendiente) {
          const pedida = lista.find(entrega => entrega.idEntrega === this.entregaPendiente);
          this.entregaPendiente = null;
          if (pedida) {
            this.abrir(pedida);
          }
        }
      },
      error: (e) => {
        this.cargandoEntregas = false;
        this.error = mensajeError(e, 'No se pudieron cargar las entregas.');
      }
    });
  }

  abrir(entrega: EntregaResumen): void {
    this.seleccionada = entrega.idEntrega;
    this.detalle = null;
    this.linea = null;
    this.error = '';
    this.cargandoDetalle = true;
    this.entregaService.detalle(entrega.idEntrega).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        this.cargandoDetalle = false;
        const primera = (detalle.movimientos ?? [])
          .find(movimiento => Number(movimiento.cantidadDisponible ?? movimiento.cantidad) > 0);
        if (primera) {
          this.elegirLinea(primera);
        }
      },
      error: (e) => {
        this.cargandoDetalle = false;
        this.error = mensajeError(e, 'No se pudo abrir la entrega.');
      }
    });
  }

  elegirLinea(linea: MovimientoEntrega): void {
    this.linea = linea;
    this.cantidad = Number(linea.cantidadDisponible ?? linea.cantidad);
    this.observacion = '';
    this.descartar = false;
    this.error = '';
  }

  guardar(): void {
    if (!this.linea || this.guardando) {
      return;
    }
    const cantidad = Number(this.cantidad);
    if (!cantidad || cantidad <= 0) {
      this.error = 'La cantidad debe ser mayor que cero.';
      return;
    }
    if (cantidad > this.disponible) {
      this.error = `Solo quedan ${this.disponible} disponibles para devolver.`;
      return;
    }
    const observacion = this.observacion.trim();
    if (!observacion) {
      this.error = 'La devolución necesita una observación.';
      return;
    }

    this.guardando = true;
    this.error = '';
    this.movimientoEspecial.devolver({
      idMovimientoOrigen: this.linea.idMovimiento,
      cantidad,
      observacion,
      descartar: this.descartar
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.toast.mostrar(this.descartar ? 'Devolución y baja registradas' : 'Devolución registrada');
        this.recargarDetalle();
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar la devolución.');
      }
    });
  }

  private recargarDetalle(): void {
    if (!this.seleccionada) {
      return;
    }
    const id = this.seleccionada;
    this.entregaService.detalle(id).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        const primera = (detalle.movimientos ?? [])
          .find(movimiento => Number(movimiento.cantidadDisponible ?? movimiento.cantidad) > 0);
        if (primera) {
          this.elegirLinea(primera);
        } else {
          this.linea = null;
          this.cantidad = null;
        }
      },
      error: () => undefined
    });
  }
}
