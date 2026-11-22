import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { forkJoin } from 'rxjs';
import { Area } from '../../model/area';
import { Entrega, EntregaResumen, FiltroEntregas, MovimientoEntrega, TotalEntrega } from '../../model/entrega';
import { Persona } from '../../model/persona';
import { Producto } from '../../model/producto';
import { AreaService } from '../../service/area.service';
import { EntregaService } from '../../service/entrega.service';
import { MovimientoEspecialService } from '../../service/movimiento-especial.service';
import { PersonaService } from '../../service/persona.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

interface DevuelveForm {
  cantidad: number | null;
  observacion: string;
  descartar: boolean;
}

/**
 * Historial de entregas (RF21, ECUS-17). Es la pantalla que responde «qué se le
 * entregó a Consuelo este mes»: se filtra por persona y el servidor devuelve sus
 * entregas con los destinos de cada línea.
 */
@Component({
  selector: 'app-entregas',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink, NgSelectModule],
  templateUrl: './entregas.component.html',
  styleUrl: './entregas.component.css'
})
export class EntregasComponent implements OnInit {
  personas: Persona[] = [];
  areas: Area[] = [];
  productos: Producto[] = [];

  filtro: FiltroEntregas = { desde: '', hasta: '', idPersona: null, idArea: null, idProducto: null };
  /** El historial muestra un circuito por vez: el de área o el del personal (D45). */
  tipo: 'AREA' | 'PERSONAL' = 'AREA';
  entregas: EntregaResumen[] = [];
  totales: TotalEntrega[] = [];

  seleccionada: number | null = null;
  detalle: Entrega | null = null;

  /** Línea de la que se está devolviendo algo, si hay una abierta. */
  devolviendo: number | null = null;
  devuelve: DevuelveForm = this.devuelveVacio();
  guardandoDevolucion = false;

  cargando = false;
  cargandoDetalle = false;
  error = '';

  constructor(
    private personasService: PersonaService,
    private areasService: AreaService,
    private productosService: ProductoService,
    private entregaService: EntregaService,
    private movimientoEspecial: MovimientoEspecialService,
    private toast: ToastService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.esteMes();
    this.cargarCatalogos();
    const ver = Number(this.route.snapshot.queryParamMap.get('ver'));
    if (!ver) {
      this.cargar();
      return;
    }
    this.entregaService.detalle(ver).subscribe({
      next: (detalle) => {
        this.tipo = detalle.tipo === 'PERSONAL' ? 'PERSONAL' : 'AREA';
        this.cargar({ id: ver, detalle });
      },
      error: () => this.cargar()
    });
  }

  get hayFiltro(): boolean {
    return Boolean(this.filtro.idPersona || this.filtro.idArea || this.filtro.idProducto);
  }

  get costoDetalle(): number {
    return (this.detalle?.movimientos ?? []).reduce((suma, m) => suma + m.cantidad * m.costoUnitario, 0);
  }

  /** `abrir` deja el detalle listo cuando se llega desde el kárdex. */
  cargar(abrir?: { id: number; detalle: Entrega }): void {
    this.cargando = true;
    this.error = '';
    this.seleccionada = null;
    this.detalle = null;
    forkJoin({
      entregas: this.entregaService.listar({ ...this.filtro, tipo: this.tipo }),
      totales: this.entregaService.totales({ ...this.filtro, tipo: this.tipo })
    }).subscribe({
      next: ({ entregas, totales }) => {
        this.entregas = entregas;
        this.totales = totales;
        this.cargando = false;
        if (abrir) {
          this.seleccionada = abrir.id;
          this.detalle = abrir.detalle;
        }
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudieron cargar las entregas.');
      }
    });
  }

  /** Vuelve al mes en curso, que es el estado con el que se entra a la pantalla. */
  reiniciar(): void {
    this.esteMes();
    this.cargar();
  }

  cambiarVista(tipo: 'AREA' | 'PERSONAL'): void {
    if (this.tipo === tipo) {
      return;
    }
    this.tipo = tipo;
    this.filtro.idArea = null;
    this.cargar();
  }

  abrir(entrega: EntregaResumen): void {
    if (this.seleccionada === entrega.idEntrega) {
      this.seleccionada = null;
      this.detalle = null;
      return;
    }
    this.seleccionada = entrega.idEntrega;
    this.devolviendo = null;
    this.detalle = null;
    this.recargarDetalle(entrega.idEntrega);
  }

  abrirDevolucion(idMovimiento: number): void {
    if (this.devolviendo === idMovimiento) {
      this.cancelarDevolucion();
      return;
    }
    this.devolviendo = idMovimiento;
    this.devuelve = this.devuelveVacio();
    this.devuelve.cantidad = 1;
  }

  cancelarDevolucion(): void {
    this.devolviendo = null;
    this.devuelve = this.devuelveVacio();
  }

  /**
   * Devolver suma al lote de origen y exige observación (RN25). Si el producto
   * está roto, la misma acción lo devuelve y lo descarta (D39).
   */
  guardarDevolucion(linea: MovimientoEntrega): void {
    if (this.guardandoDevolucion) {
      return;
    }
    const observacion = this.devuelve.observacion.trim();
    if (!observacion) {
      this.error = 'La devolución necesita una observación.';
      return;
    }
    const cantidad = Number(this.devuelve.cantidad);
    if (!cantidad || cantidad <= 0) {
      this.error = 'Indicá cuánto vuelve al depósito.';
      return;
    }
    const disponible = linea.cantidadDisponible ?? linea.cantidad;
    if (cantidad > disponible) {
      this.error = `De ${linea.producto} quedan ${disponible} sin devolver.`;
      return;
    }

    this.guardandoDevolucion = true;
    this.error = '';
    this.movimientoEspecial.devolver({
      idMovimientoOrigen: linea.idMovimiento,
      cantidad,
      observacion,
      descartar: this.devuelve.descartar
    }).subscribe({
      next: (resultado) => {
        this.guardandoDevolucion = false;
        this.devolviendo = null;
        this.devuelve = this.devuelveVacio();
        this.toast.mostrar(resultado.idMovimientoBaja
          ? 'Devuelto y descartado'
          : 'Devolución registrada');
        if (this.seleccionada) {
          this.recargarDetalle(this.seleccionada);
        }
        this.cargarTotales();
      },
      error: (e) => {
        this.guardandoDevolucion = false;
        this.error = mensajeError(e, 'No se pudo registrar la devolución.');
      }
    });
  }

  private recargarDetalle(id: number): void {
    this.cargandoDetalle = true;
    this.entregaService.detalle(id).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        this.cargandoDetalle = false;
      },
      error: (e) => {
        this.cargandoDetalle = false;
        this.error = mensajeError(e, 'No se pudo abrir la entrega.');
      }
    });
  }

  private cargarTotales(): void {
    this.entregaService.totales(this.filtro).subscribe({
      next: (totales) => this.totales = totales
    });
  }

  private devuelveVacio(): DevuelveForm {
    return { cantidad: null, observacion: '', descartar: false };
  }

  etiquetaFecha(fecha: string): string {
    const [ano, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  private cargarCatalogos(): void {
    this.personasService.listar().subscribe({ next: (lista) => this.personas = lista });
    this.areasService.listar().subscribe({ next: (lista) => this.areas = lista.filter(a => a.activo) });
    this.productosService.listar(false).subscribe({ next: (lista) => this.productos = lista.filter(p => p.activo) });
  }

  private esteMes(): void {
    const hoy = new Date();
    this.filtro = {
      desde: this.aInput(new Date(hoy.getFullYear(), hoy.getMonth(), 1)),
      hasta: this.aInput(hoy),
      idPersona: null,
      idArea: null,
      idProducto: null
    };
  }

  private aInput(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
