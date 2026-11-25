import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { Area } from '../../model/area';
import { Entrega, LineaEntrega, LoteDisponible } from '../../model/entrega';
import { Persona } from '../../model/persona';
import { Producto } from '../../model/producto';
import { AreaService } from '../../service/area.service';
import { EntregaService } from '../../service/entrega.service';
import { PersonaService } from '../../service/persona.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

interface LineaForm {
  idArea: number | null;
  idProducto: number | null;
  idLote: number | null;
  cantidad: number | null;
  lotes: LoteDisponible[];
  cargandoLotes: boolean;
}

@Component({
  selector: 'app-entrega',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink, NgSelectModule],
  templateUrl: './entrega.component.html',
  styleUrl: './entrega.component.css'
})
export class EntregaComponent implements OnInit {
  /** `AREA` es el circuito de todos los días; `PERSONAL`, el material de cada persona (D45). */
  modo: 'AREA' | 'PERSONAL' = 'AREA';
  areas: Area[] = [];
  productos: Producto[] = [];
  personas: Persona[] = [];
  /** Listas estables por área: el selector no debe recibir un array nuevo en cada ciclo. */
  private porArea = new Map<number, Producto[]>();
  private sinArea: Producto[] = [];
  lineas: LineaForm[] = [this.lineaVacia()];
  /** Quien recibe se elige del catálogo, no se escribe (D43). */
  idPersona: number | null = null;
  /** Salida para el caso raro: entregar en un área que no es de esa persona. */
  verTodasAreas = false;
  observacion = '';
  cargando = false;
  guardando = false;
  error = '';
  ultimo: Entrega | null = null;

  private cacheLotes = new Map<number, LoteDisponible[]>();

  constructor(
    private areasService: AreaService,
    private productosService: ProductoService,
    private personasService: PersonaService,
    private entregaService: EntregaService,
    private toast: ToastService,
    private route: ActivatedRoute
  ) { }

  get esPersonal(): boolean {
    return this.modo === 'PERSONAL';
  }

  /** Costo de la salida mientras se carga: cantidad por costo del lote elegido (RN13). */
  get total(): number {
    return this.lineas.reduce((suma, linea) => {
      const lote = this.loteParaCosto(linea);
      return suma + (Number(linea.cantidad) || 0) * (lote ? lote.costoUnitario : 0);
    }, 0);
  }

  /** Sin lote elegido se usa el que tomaría el servidor: el que vence primero con saldo. */
  private loteParaCosto(linea: LineaForm): LoteDisponible | undefined {
    const elegido = this.loteDe(linea);
    return elegido ?? this.loteSugerido(linea);
  }

  /** El primero que vence con saldo suficiente: el que el sistema sugiere (RN23). */
  loteSugerido(linea: LineaForm): LoteDisponible | undefined {
    const cantidad = Number(linea.cantidad) || 1;
    return linea.lotes.find(l => !l.vencido && l.saldo >= cantidad);
  }

  get areasPropias(): Area[] {
    return this.areas.filter(a => a.idPersona === this.idPersona);
  }

  get areasDisponibles(): Area[] {
    return this.verTodasAreas ? this.areas : this.areasPropias;
  }

  get sinAreasPropias(): boolean {
    return !this.esPersonal && this.idPersona !== null && this.areasPropias.length === 0;
  }

  /** Al cambiar la persona, las líneas que apuntaban a áreas ajenas se vacían. */
  personaCambio(): void {
    this.verTodasAreas = false;
    this.revalidarAreas();
  }

  verTodasCambio(): void {
    this.revalidarAreas();
  }

  private revalidarAreas(): void {
    const validas = new Set(this.areasDisponibles.map(a => a.idArea));
    for (const linea of this.lineas) {
      if (linea.idArea !== null && !validas.has(linea.idArea)) {
        linea.idArea = null;
        linea.idProducto = null;
        linea.idLote = null;
        linea.lotes = [];
        linea.cantidad = null;
      }
    }
  }

  ngOnInit(): void {
    this.modo = (this.route.snapshot.data['modo'] as 'AREA' | 'PERSONAL') ?? 'AREA';
    this.cargando = true;
    this.personasService.listar().subscribe({
      next: (lista) => this.personas = lista.filter(p => p.activo),
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo cargar el personal.');
      }
    });
    this.areasService.listar().subscribe({
      next: (lista) => {
        this.areas = lista.filter(a => a.activo);
        this.productosService.listar(false).subscribe({
          next: (productos) => {
            this.productos = productos.filter(p => p.activo);
            this.construirListas();
            this.cargando = false;
          },
          error: (e) => {
            this.cargando = false;
            this.error = mensajeError(e, 'No se pudieron cargar los productos.');
          }
        });
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudieron cargar las áreas.');
      }
    });
  }

  get puedeAgregar(): boolean {
    return this.lineas.length < 20;
  }

  areaDe(linea: LineaForm): Area | undefined {
    return this.areas.find(a => a.idArea === linea.idArea);
  }

  productoDe(linea: LineaForm): Producto | undefined {
    return this.productos.find(p => p.idProducto === linea.idProducto);
  }

  productosDisponibles(linea: LineaForm): Producto[] {
    if (this.esPersonal) {
      return this.sinArea;
    }
    const idArea = this.areaDe(linea)?.idArea;
    return idArea ? (this.porArea.get(idArea) ?? []) : this.productos;
  }

  /**
   * Arma una sola vez la lista de productos por área. Devolver un array nuevo
   * en cada detección de cambios hacía que ng-select perdiera el clic: el
   * elemento se reemplazaba entre mousedown y click (solo andaba con Enter).
   */
  private construirListas(): void {
    this.sinArea = this.productos.filter(p => !p.unaPorArea);
    this.porArea.clear();
    for (const area of this.areas) {
      const idArea = area.idArea;
      if (idArea == null) {
        continue;
      }
      this.porArea.set(idArea,
        this.productos.filter(p => area.idsProductos?.includes(Number(p.idProducto))));
    }
  }

  /** Con área y producto marcado, la cantidad es siempre 1 (RN10). */
  limitaUna(linea: LineaForm): boolean {
    const producto = this.productoDe(linea);
    return producto?.unaPorArea === true && linea.idArea !== null;
  }

  etiquetaLinea(linea: LineaForm, indice: number): string {
    const area = this.areaDe(linea);
    const producto = this.productoDe(linea);
    if (producto && area) {
      return `${producto.nombre} → ${area.nombre}`;
    }
    if (producto) {
      return producto.nombre;
    }
    if (area) {
      return area.nombre;
    }
    return `Línea ${indice + 1}`;
  }

  etiquetaLote(lote: LoteDisponible): string {
    const vence = lote.fechaVencimiento ? `vence ${lote.fechaVencimiento}` : 'sin vencimiento';
    const saldo = `quedan ${lote.saldo}`;
    return lote.vencido
      ? `Lote ${lote.idLote} · ${vence} · vencido`
      : `Lote ${lote.idLote} · ${vence} · ${saldo}`;
  }

  areaCambio(linea: LineaForm): void {
    const disponibles = this.productosDisponibles(linea);
    if (linea.idProducto && !disponibles.some(p => p.idProducto === linea.idProducto)) {
      linea.idProducto = null;
      linea.idLote = null;
      linea.lotes = [];
      linea.cantidad = null;
    }
    if (this.limitaUna(linea)) {
      linea.cantidad = 1;
    }
  }

  productoCambio(linea: LineaForm): void {
    linea.idLote = null;
    linea.lotes = [];
    const producto = this.productoDe(linea);
    const idProducto = producto?.idProducto;
    if (!idProducto) {
      return;
    }
    if (this.limitaUna(linea)) {
      linea.cantidad = 1;
    }
    const cacheado = this.cacheLotes.get(idProducto);
    if (cacheado) {
      linea.lotes = cacheado;
      this.sugerirLote(linea);
      return;
    }
    linea.cargandoLotes = true;
    this.productosService.lotes(idProducto).subscribe({
      next: (lotes) => {
        linea.cargandoLotes = false;
        this.cacheLotes.set(idProducto, lotes);
        linea.lotes = lotes;
        this.sugerirLote(linea);
      },
      error: (e) => {
        linea.cargandoLotes = false;
        this.error = mensajeError(e, 'No se pudieron cargar los lotes.');
      }
    });
  }

  loteDe(linea: LineaForm): LoteDisponible | undefined {
    return linea.lotes.find(l => l.idLote === linea.idLote);
  }

  agregarLinea(): void {
    if (this.puedeAgregar) {
      this.lineas = [...this.lineas, this.lineaVacia()];
    }
  }

  quitarLinea(indice: number): void {
    if (this.lineas.length === 1) {
      this.lineas = [this.lineaVacia()];
      return;
    }
    this.lineas = this.lineas.filter((_, i) => i !== indice);
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }
    this.error = '';
    if (!this.idPersona) {
      this.error = 'Elegí quién recibe la entrega.';
      return;
    }

    const lineas: LineaEntrega[] = [];
    const destinos = new Set<string>();
    for (const [indice, linea] of this.lineas.entries()) {
      if (!linea.idProducto) {
        this.error = `Elegí el producto en la línea ${indice + 1}.`;
        return;
      }
      const producto = this.productoDe(linea);
      const cantidad = Number(linea.cantidad);
      if (!this.esPersonal && linea.idArea === null) {
        this.error = `Elegí el área de destino en la línea ${indice + 1}.`;
        return;
      }
      if (linea.lotes.length === 0) {
        this.error = `${producto?.nombre ?? 'Ese producto'} no tiene saldo en ningún lote.`;
        return;
      }
      if (!cantidad || cantidad <= 0) {
        this.error = `La cantidad de ${producto?.nombre ?? 'la línea'} debe ser mayor que cero.`;
        return;
      }
      if (this.limitaUna(linea) && cantidad !== 1) {
        this.error = `A un área se entrega una unidad por vez de ${producto?.nombre}.`;
        return;
      }
      if (linea.idArea !== null) {
        const clave = `${linea.idArea}:${linea.idProducto}`;
        if (destinos.has(clave)) {
          this.error = `Ya hay una línea de ${producto?.nombre} para ${this.areaDe(linea)?.nombre}.`;
          return;
        }
        destinos.add(clave);
      }
      const lote = this.loteDe(linea);
      if (lote && lote.saldo < cantidad) {
        this.error = `El lote ${lote.idLote} de ${producto?.nombre} tiene ${lote.saldo} disponible.`;
        return;
      }
      lineas.push({
        idProducto: Number(linea.idProducto),
        idArea: this.esPersonal ? null : linea.idArea,
        idLote: linea.idLote,
        cantidad
      });
    }

    this.guardando = true;
    this.entregaService.registrar({
      tipo: this.modo,
      idPersona: this.idPersona,
      observacion: this.observacion.trim() || null,
      lineas
    }).subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.ultimo = guardada;
        this.idPersona = null;
        this.observacion = '';
        this.lineas = [this.lineaVacia()];
        this.toast.mostrar('Entrega registrada');
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar la entrega.');
      }
    });
  }

  private sugerirLote(linea: LineaForm): void {
    const cantidad = Number(linea.cantidad) || 1;
    const lote = linea.lotes.find(l => !l.vencido && l.saldo >= cantidad);
    linea.idLote = lote ? lote.idLote : null;
  }

  private lineaVacia(): LineaForm {
    return {
      idArea: null,
      idProducto: null,
      idLote: null,
      cantidad: null,
      lotes: [],
      cargandoLotes: false
    };
  }
}
