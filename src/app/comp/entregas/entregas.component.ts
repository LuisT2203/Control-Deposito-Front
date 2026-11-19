import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Area } from '../../model/area';
import { Entrega, EntregaResumen, FiltroEntregas, TotalEntrega } from '../../model/entrega';
import { Persona } from '../../model/persona';
import { Producto } from '../../model/producto';
import { AreaService } from '../../service/area.service';
import { EntregaService } from '../../service/entrega.service';
import { PersonaService } from '../../service/persona.service';
import { ProductoService } from '../../service/producto.service';
import { mensajeError } from '../../utils/mensaje-error';

/**
 * Historial de entregas (RF21, ECUS-17). Es la pantalla que responde «qué se le
 * entregó a Consuelo este mes»: se filtra por persona y el servidor devuelve sus
 * entregas con los destinos de cada línea.
 */
@Component({
  selector: 'app-entregas',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink],
  templateUrl: './entregas.component.html',
  styleUrl: './entregas.component.css'
})
export class EntregasComponent implements OnInit {
  personas: Persona[] = [];
  areas: Area[] = [];
  productos: Producto[] = [];

  filtro: FiltroEntregas = { desde: '', hasta: '', idPersona: null, idArea: null, idProducto: null };
  entregas: EntregaResumen[] = [];
  totales: TotalEntrega[] = [];

  seleccionada: number | null = null;
  detalle: Entrega | null = null;

  cargando = false;
  cargandoDetalle = false;
  error = '';

  constructor(
    private personasService: PersonaService,
    private areasService: AreaService,
    private productosService: ProductoService,
    private entregaService: EntregaService
  ) { }

  ngOnInit(): void {
    this.esteMes();
    this.cargarCatalogos();
    this.cargar();
  }

  get hayFiltro(): boolean {
    return Boolean(this.filtro.idPersona || this.filtro.idArea || this.filtro.idProducto);
  }

  get costoDetalle(): number {
    return (this.detalle?.movimientos ?? []).reduce((suma, m) => suma + m.cantidad * m.costoUnitario, 0);
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.seleccionada = null;
    this.detalle = null;
    forkJoin({
      entregas: this.entregaService.listar(this.filtro),
      totales: this.entregaService.totales(this.filtro)
    }).subscribe({
      next: ({ entregas, totales }) => {
        this.entregas = entregas;
        this.totales = totales;
        this.cargando = false;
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

  abrir(entrega: EntregaResumen): void {
    if (this.seleccionada === entrega.idEntrega) {
      this.seleccionada = null;
      this.detalle = null;
      return;
    }
    this.seleccionada = entrega.idEntrega;
    this.detalle = null;
    this.cargandoDetalle = true;
    this.entregaService.detalle(entrega.idEntrega).subscribe({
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
