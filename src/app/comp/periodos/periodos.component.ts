import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { RouterLink } from '@angular/router';
import { Area } from '../../model/area';
import { Periodo } from '../../model/periodo';
import { Producto } from '../../model/producto';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
import { PeriodoService } from '../../service/periodo.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

interface GrupoPeriodo {
  idProducto: number;
  producto: string;
  unidad: string;
  periodos: Periodo[];
  totalEntregado: number;
  totalDevuelto: number;
  promedioDias: number | null;
}

/**
 * Períodos por área y producto (ECUS-11, ECUS-14). La entrega abre el período
 * y la siguiente lo cierra; acá se consultan y la administradora puede cerrar
 * a mano con un motivo (RN34).
 */
@Component({
  selector: 'app-periodos',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, NgSelectModule],
  templateUrl: './periodos.component.html',
  styleUrl: './periodos.component.css'
})
export class PeriodosComponent implements OnInit {

  areas: Area[] = [];
  productos: Producto[] = [];
  idArea: number | null = null;
  idProducto: number | null = null;
  periodos: Periodo[] = [];
  cargando = false;
  error = '';

  cerrando: Periodo | null = null;
  motivo = '';
  guardando = false;
  errorCierre = '';

  constructor(
    public auth: AuthService,
    private areaService: AreaService,
    private productoService: ProductoService,
    private periodoService: PeriodoService,
    private toast: ToastService
  ) { }

  get esAdmin(): boolean {
    return this.auth.esAdmin();
  }

  get productosDelArea(): Producto[] {
    return this.idArea ? (this.porArea.get(this.idArea) ?? []) : [];
  }

  /** Lista estable por área para el selector; no se recalcula en cada ciclo. */
  private porArea = new Map<number, Producto[]>();

  private construirPorArea(): void {
    if (!this.areas.length || !this.productos.length) {
      return;
    }
    this.porArea.clear();
    for (const area of this.areas) {
      const idArea = area.idArea;
      if (idArea == null) {
        continue;
      }
      const habilitados = new Set(area.idsProductos ?? []);
      this.porArea.set(idArea, this.productos.filter(p => habilitados.has(p.idProducto!)));
    }
  }

  get grupos(): GrupoPeriodo[] {
    const grupos = new Map<number, GrupoPeriodo>();
    for (const periodo of this.periodos) {
      let grupo = grupos.get(periodo.idProducto);
      if (!grupo) {
        grupo = {
          idProducto: periodo.idProducto,
          producto: periodo.producto,
          unidad: periodo.unidad,
          periodos: [],
          totalEntregado: 0,
          totalDevuelto: 0,
          promedioDias: null
        };
        grupos.set(periodo.idProducto, grupo);
      }
      grupo.periodos.push(periodo);
      grupo.totalEntregado += periodo.cantidadEntregada;
      grupo.totalDevuelto += periodo.cantidadDevuelta;
    }
    for (const grupo of grupos.values()) {
      const cerrados = grupo.periodos.filter(p => !p.abierto && p.dias !== null);
      grupo.promedioDias = cerrados.length
        ? cerrados.reduce((suma, p) => suma + Number(p.dias), 0) / cerrados.length
        : null;
    }
    return [...grupos.values()].sort((a, b) => a.producto.localeCompare(b.producto));
  }

  ngOnInit(): void {
    this.areaService.listar().subscribe({
      next: (areas) => {
        this.areas = areas;
        this.construirPorArea();
        this.idArea = areas.length ? areas[0].idArea ?? null : null;
        this.cargar();
      },
      error: (e) => this.error = mensajeError(e, 'No se pudieron cargar las áreas.')
    });
    this.productoService.listar().subscribe({
      next: (productos) => {
        this.productos = productos;
        this.construirPorArea();
      },
      error: () => undefined
    });
  }

  areaCambio(): void {
    this.idProducto = null;
    this.cargar();
  }

  cargar(): void {
    if (!this.idArea) {
      this.periodos = [];
      return;
    }
    this.error = '';
    this.cargando = true;
    this.periodoService.listar(this.idArea, this.idProducto).subscribe({
      next: (periodos) => {
        this.periodos = periodos;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudieron cargar los períodos.');
      }
    });
  }

  abrirCierre(periodo: Periodo): void {
    this.cerrando = periodo;
    this.motivo = '';
    this.errorCierre = '';
  }

  cancelarCierre(): void {
    this.cerrando = null;
    this.motivo = '';
    this.errorCierre = '';
  }

  confirmarCierre(): void {
    if (!this.cerrando || this.guardando) {
      return;
    }
    const motivo = this.motivo.trim();
    if (!motivo) {
      this.errorCierre = 'Indicá el motivo del cierre.';
      return;
    }
    this.guardando = true;
    this.errorCierre = '';
    this.periodoService.cerrar(this.cerrando.idPeriodo, motivo).subscribe({
      next: (cerrado) => {
        this.guardando = false;
        this.cerrando = null;
        this.motivo = '';
        this.toast.mostrar(`Período de ${cerrado.producto} cerrado`);
        this.cargar();
      },
      error: (e) => {
        this.guardando = false;
        this.errorCierre = mensajeError(e, 'No se pudo cerrar el período.');
      }
    });
  }
}
