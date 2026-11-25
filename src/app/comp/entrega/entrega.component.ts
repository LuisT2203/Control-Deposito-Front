import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { forkJoin, map } from 'rxjs';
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
import { primerVencimiento } from '../../utils/lotes';

interface LineaForm {
  uid: number;
  idProducto: number | null;
  idLote: number | null;
  cantidad: number | null;
  lotes: LoteDisponible[];
  cargandoLotes: boolean;
  /** Lote que vence primero entre los disponibles, para marcarlo en la lista. */
  idVencePrimero: number | null;
  /** Aviso inmediato de la propia línea (por ejemplo, producto repetido). */
  aviso: string | null;
}

/** El área se elige una vez y adentro van sus productos, como en el prototipo. */
interface GrupoForm {
  idArea: number | null;
  lineas: LineaForm[];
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
  private siguienteUid = 1;
  grupos: GrupoForm[] = [this.grupoVacio()];
  /** Quien recibe se elige del catálogo, no se escribe (D43). */
  idPersona: number | null = null;
  /** Salida para el caso raro: entregar en un área que no es de esa persona. */
  verTodasAreas = false;
  observacion = '';
  cargando = false;
  guardando = false;
  consultando = false;
  error = '';
  ultimo: Entrega | null = null;
  /** Entregas repetidas en menos de 24 h que esperan confirmación. */
  repeticiones: string[] = [];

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

  get receptor(): string {
    return this.personas.find(p => p.idPersona === this.idPersona)?.nombre ?? '';
  }

  /** Todas las líneas, sin importar el grupo: lo que se manda al servidor. */
  get lineas(): LineaForm[] {
    return this.grupos.flatMap(grupo => grupo.lineas);
  }

  get cantidadLineas(): number {
    return this.lineas.length;
  }

  get cantidadAreas(): number {
    return new Set(this.grupos.map(grupo => grupo.idArea).filter(id => id !== null)).size;
  }

  get lineasSinArea(): number {
    if (this.esPersonal) {
      return 0;
    }
    return this.grupos.filter(grupo => grupo.idArea === null).length;
  }

  get puedeAgregar(): boolean {
    return this.lineas.length < 20;
  }

  get puedeAgregarGrupo(): boolean {
    return !this.esPersonal && this.puedeAgregar;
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

  /** Al cambiar la persona, los grupos que apuntaban a áreas ajenas se vacían. */
  personaCambio(): void {
    this.verTodasAreas = false;
    this.revalidarAreas();
  }

  verTodasCambio(): void {
    this.revalidarAreas();
  }

  private revalidarAreas(): void {
    const validas = new Set(this.areasDisponibles.map(a => a.idArea));
    for (const grupo of this.grupos) {
      if (grupo.idArea !== null && !validas.has(grupo.idArea)) {
        grupo.idArea = null;
        grupo.lineas = [this.lineaVacia()];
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

  areaDeGrupo(grupo: GrupoForm): Area | undefined {
    return this.areas.find(a => a.idArea === grupo.idArea);
  }

  productoDe(linea: LineaForm): Producto | undefined {
    return this.productos.find(p => p.idProducto === linea.idProducto);
  }

  productosDisponibles(grupo: GrupoForm): Producto[] {
    if (this.esPersonal) {
      return this.sinArea;
    }
    const idArea = this.areaDeGrupo(grupo)?.idArea;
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
  limitaUna(grupo: GrupoForm, linea: LineaForm): boolean {
    const producto = this.productoDe(linea);
    return producto?.unaPorArea === true && grupo.idArea !== null;
  }

  etiquetaGrupo(grupo: GrupoForm, indice: number): string {
    if (this.esPersonal) {
      return 'Productos para la persona';
    }
    const area = this.areaDeGrupo(grupo);
    return area ? area.nombre : `Área ${indice + 1}`;
  }

  etiquetaLote(lote: LoteDisponible): string {
    const vence = lote.fechaVencimiento ? `vence ${this.fechaCorta(lote.fechaVencimiento)}` : 'sin venc.';
    return lote.vencido
      ? `Lote ${lote.idLote} · ${vence} · vencido`
      : `Lote ${lote.idLote} · ${vence} · ${lote.saldo}`;
  }

  private fechaCorta(iso: string): string {
    const [anio, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${anio.slice(2)}`;
  }

  /** Cambiar el área del grupo limpia los productos que no van en ella. */
  areaCambio(grupo: GrupoForm): void {
    const disponibles = this.productosDisponibles(grupo);
    for (const linea of grupo.lineas) {
      linea.aviso = null;
      if (linea.idProducto && !disponibles.some(p => p.idProducto === linea.idProducto)) {
        this.limpiarLinea(linea);
      } else if (this.limitaUna(grupo, linea)) {
        linea.cantidad = 1;
      }
    }
  }

  productoCambio(grupo: GrupoForm, linea: LineaForm, idProducto: number | null): void {
    linea.aviso = null;
    linea.idProducto = idProducto;
    const repetido = idProducto !== null
      && grupo.lineas.some(otra => otra !== linea && otra.idProducto === idProducto);
    if (repetido) {
      const nombre = this.productos.find(p => p.idProducto === idProducto)?.nombre ?? 'Ese producto';
      const area = this.areaDeGrupo(grupo)?.nombre;
      // Se limpia en el siguiente turno: ng-select necesita registrar primero el
      // valor elegido para que el cambio a nulo lo borre de la pantalla.
      setTimeout(() => {
        this.limpiarLinea(linea);
        linea.cantidad = 1;
        linea.aviso = `Ya agregaste ${nombre}${area ? ' a ' + area : ''} en esta entrega.`;
      });
      return;
    }
    linea.idLote = null;
    linea.lotes = [];
    linea.idVencePrimero = null;
    const producto = this.productoDe(linea);
    const idProd = producto?.idProducto;
    if (!idProd) {
      return;
    }
    if (this.limitaUna(grupo, linea)) {
      linea.cantidad = 1;
    }
    const cacheado = this.cacheLotes.get(idProd);
    if (cacheado) {
      linea.lotes = cacheado;
      linea.idVencePrimero = primerVencimiento(cacheado);
      this.sugerirLote(linea);
      return;
    }
    linea.cargandoLotes = true;
    this.productosService.lotes(idProd).subscribe({
      next: (lotes) => {
        linea.cargandoLotes = false;
        this.cacheLotes.set(idProd, lotes);
        linea.lotes = lotes;
        linea.idVencePrimero = primerVencimiento(lotes);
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

  agregarGrupo(): void {
    if (this.puedeAgregarGrupo) {
      this.grupos = [...this.grupos, this.grupoVacio()];
    }
  }

  quitarGrupo(grupo: GrupoForm): void {
    const restantes = this.grupos.filter(g => g !== grupo);
    this.grupos = restantes.length ? restantes : [this.grupoVacio()];
  }

  agregarLinea(grupo: GrupoForm): void {
    if (this.puedeAgregar) {
      grupo.lineas = [...grupo.lineas, this.lineaVacia()];
    }
  }

  quitarLinea(grupo: GrupoForm, indice: number): void {
    grupo.lineas = grupo.lineas.filter((_, i) => i !== indice);
    if (!grupo.lineas.length) {
      if (this.grupos.length === 1) {
        grupo.lineas = [this.lineaVacia()];
      } else {
        this.quitarGrupo(grupo);
      }
    }
  }

  guardar(forzar = false): void {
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
    let numero = 0;
    for (const [indiceGrupo, grupo] of this.grupos.entries()) {
      if (!this.esPersonal && grupo.idArea === null) {
        this.error = `Elegí el área del grupo ${indiceGrupo + 1}.`;
        return;
      }
      for (const linea of grupo.lineas) {
        numero++;
        if (!linea.idProducto) {
          this.error = `Elegí el producto en la línea ${numero}.`;
          return;
        }
        const producto = this.productoDe(linea);
        const cantidad = Number(linea.cantidad);
        if (linea.lotes.length === 0) {
          this.error = `${producto?.nombre ?? 'Ese producto'} no tiene saldo en ningún lote.`;
          return;
        }
        if (!cantidad || cantidad <= 0) {
          this.error = `La cantidad de ${producto?.nombre ?? 'la línea'} debe ser mayor que cero.`;
          return;
        }
        if (this.limitaUna(grupo, linea) && cantidad !== 1) {
          this.error = `A un área se entrega una unidad por vez de ${producto?.nombre}.`;
          return;
        }
        if (grupo.idArea !== null) {
          const clave = `${grupo.idArea}:${linea.idProducto}`;
          if (destinos.has(clave)) {
            this.error = `Ya hay una línea de ${producto?.nombre} para ${this.areaDeGrupo(grupo)?.nombre}.`;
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
          idArea: this.esPersonal ? null : grupo.idArea,
          idLote: linea.idLote,
          cantidad
        });
      }
    }

    const avisos = this.lineasParaAviso();
    if (!forzar && avisos.length) {
      this.consultando = true;
      forkJoin(avisos.map(a => this.entregaService.ultima(a.idArea, a.idProducto).pipe(
        map(fecha => ({ ...a, fecha }))
      ))).subscribe({
        next: (resultados) => {
          this.consultando = false;
          const recientes = resultados
            .filter(r => r.fecha && this.esReciente(r.fecha))
            .map(r => `${r.producto} · ${r.area}: ${this.textoUltima(r.fecha as string)}`);
          if (recientes.length) {
            this.repeticiones = recientes;
            return;
          }
          this.enviar(lineas, false);
        },
        error: () => {
          this.consultando = false;
          this.enviar(lineas, false);
        }
      });
      return;
    }
    this.enviar(lineas, forzar);
  }

  /** La persona vio el aviso y decide registrar igual (cierra y abre período). */
  confirmarRepeticionAhora(): void {
    this.repeticiones = [];
    this.guardar(true);
  }

  cancelarRepeticion(): void {
    this.repeticiones = [];
  }

  private enviar(lineas: LineaEntrega[], forzar: boolean): void {
    this.guardando = true;
    this.entregaService.registrar({
      tipo: this.modo,
      idPersona: this.idPersona ?? undefined,
      observacion: this.observacion.trim() || null,
      lineas,
      confirmarRepeticion: forzar
    }).subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.repeticiones = [];
        this.ultimo = guardada;
        this.idPersona = null;
        this.observacion = '';
        this.grupos = [this.grupoVacio()];
        this.toast.mostrar('Entrega registrada');
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo registrar la entrega.');
      }
    });
  }

  private lineasParaAviso(): { idArea: number; idProducto: number; area: string; producto: string }[] {
    const salida: { idArea: number; idProducto: number; area: string; producto: string }[] = [];
    for (const grupo of this.grupos) {
      if (grupo.idArea === null) {
        continue;
      }
      const area = this.areaDeGrupo(grupo)?.nombre ?? '';
      for (const linea of grupo.lineas) {
        if (linea.idProducto === null) {
          continue;
        }
        salida.push({
          idArea: grupo.idArea,
          idProducto: Number(linea.idProducto),
          area,
          producto: this.productoDe(linea)?.nombre ?? ''
        });
      }
    }
    return salida;
  }

  private esReciente(fecha: string): boolean {
    return Date.now() - new Date(fecha).getTime() < 24 * 60 * 60 * 1000;
  }

  private textoUltima(fecha: string): string {
    const cuando = new Date(fecha);
    const hora = cuando.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
    const mismoDia = cuando.toDateString() === new Date().toDateString();
    return mismoDia ? `hoy a las ${hora}` : `el ${cuando.toLocaleDateString('es-PE')} a las ${hora}`;
  }

  private limpiarLinea(linea: LineaForm): void {
    linea.idProducto = null;
    linea.idLote = null;
    linea.cantidad = null;
    linea.lotes = [];
    linea.idVencePrimero = null;
  }

  private sugerirLote(linea: LineaForm): void {
    const cantidad = Number(linea.cantidad) || 1;
    const lote = linea.lotes.find(l => !l.vencido && l.saldo >= cantidad);
    linea.idLote = lote ? lote.idLote : null;
  }

  private lineaVacia(): LineaForm {
    return {
      uid: this.siguienteUid++,
      idProducto: null,
      idLote: null,
      cantidad: 1,
      lotes: [],
      cargandoLotes: false,
      idVencePrimero: null,
      aviso: null
    };
  }

  private grupoVacio(): GrupoForm {
    return { idArea: null, lineas: [this.lineaVacia()] };
  }
}
