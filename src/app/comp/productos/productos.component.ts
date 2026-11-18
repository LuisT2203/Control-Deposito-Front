import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MensajeResponse } from '../../model/mensaje-response';
import { Kardex, Movimiento, ReciboCompra, ReciboVenta } from '../../model/movimiento';
import { Producto } from '../../model/producto';
import { ResumenProductos } from '../../model/resumen-productos';
import { LocalService } from '../../service/local.service';
import { FechaCortaPipe } from '../../pipes/fecha-corta.pipe';
import { MovimientoService } from '../../service/movimiento.service';
import { ProductoService } from '../../service/producto.service';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { COLOR_TODAS, colorCategoria } from '../../tema-tienda';
import { SolesPipe } from '../../pipes/soles.pipe';
import { DrawerComponent } from '../drawer/drawer.component';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [FormsModule, RouterLink, DrawerComponent, SolesPipe, FechaCortaPipe],
  templateUrl: './productos.component.html',
  styleUrl: './productos.component.css'
})
export class ProductosComponent implements OnInit, OnDestroy {
  idLocal = 0;
  nombreLocal = '';
  exigeTalla = false;
  productos: Producto[] = [];
  categorias: string[] = [];
  texto = '';
  categoria = '';
  conteos: { tipo: string; fichas: number; unidades: number; sinStock: number }[] = [];
  soloSinStock = false;
  soloSinPrecio = false;
  vista: 'precios' | 'costos' | 'tarjetas' = 'precios';
  pagina = 0;
  tamano = 30;
  totalCoinciden = 0;
  resumen: ResumenProductos | null = null;
  resumenCargando = false;
  error = '';
  aviso = '';
  mostrandoFormulario = false;
  editandoId: number | null = null;
  form: Producto = { codigo: '', nombre: '' };
  ficha: { producto: Producto; movimientos: Movimiento[] } | null = null;
  prenda: { id: number; codigo: string; nombre: string; talla: string | null; stock?: number;   precio: number | null; costo: number | null }[] | null = null;
  mismoPrecio: number | null = null;
  mismoCosto: number | null = null;
  errorPrenda = '';
  avisoPrenda = '';
  reciboVenta: ReciboVenta | null = null;
  reciboCompra: ReciboCompra | null = null;
  nuevoPrecio: number | null = null;
  nuevoCosto: number | null = null;
  errorPrecio = '';
  avisoPrecio = '';
  private rutaSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private localesService: LocalService,
    private productosService: ProductoService,
    private movimientosService: MovimientoService,
    private authService: AuthService,
    private toast: ToastService
  ) { }

  ngOnInit(): void {
    this.esAdmin = this.authService.esAdmin();
    this.vista = this.vistaInicial();
    this.rutaSub = this.route.paramMap.subscribe((params: ParamMap) => {
      const nuevo = Number(params.get('idLocal'));
      if (nuevo !== this.idLocal) {
        this.texto = '';
        this.categoria = '';
        this.soloSinStock = false;
        this.soloSinPrecio = false;
        this.ficha = null;
        this.prenda = null;
        this.mostrandoFormulario = false;
        this.resetearImport();
      }
      this.idLocal = nuevo;
      this.pagina = 0;
      this.cargarContexto();
      this.cargar();
    });
  }

  ngOnDestroy(): void {
    this.rutaSub?.unsubscribe();
  }

  private cargarContexto(): void {
    this.localesService.listarLocales().subscribe({
      next: (resp: MensajeResponse) => {
        const locales = (resp.object as { idLocal: number; nombre: string; exigeTalla: boolean }[]) ?? [];
        const loc = locales.find(l => l.idLocal === this.idLocal);
        this.nombreLocal = loc?.nombre ?? '';
        this.exigeTalla = loc?.exigeTalla ?? false;
      }
    });
    this.productosService.categorias(this.idLocal).subscribe({
      next: (resp: MensajeResponse) => {
        this.categorias = (resp.object as string[]) ?? [];
      }
    });
    this.productosService.conteoCategorias(this.idLocal).subscribe({
      next: (resp: MensajeResponse) => {
        this.conteos = (resp.object as { tipo: string; fichas: number; unidades: number; sinStock: number }[]) ?? [];
      }
    });
  }

  cargar(): void {
    this.error = '';
    this.resumenCargando = true;
    this.productosService.buscar(this.idLocal, this.texto.trim(), this.categoria, this.soloSinStock, this.pagina, this.tamano, this.soloSinPrecio).subscribe({
      next: (resp: MensajeResponse) => {
        const r = resp.object as { items: Producto[]; total: number };
        this.productos = r.items ?? [];
        this.totalCoinciden = r.total ?? 0;
        if (!this.productos.length && this.pagina > 0) {
          this.pagina = this.pagina - 1;
          this.cargar();
        }
      },
      error: (e) => {
        this.error = this.mensajeError(e);
      }
    });
    this.productosService.resumen(this.idLocal, this.texto.trim(), this.categoria, this.soloSinStock, this.soloSinPrecio).subscribe({
      next: (resp: MensajeResponse) => {
        this.resumen = (resp.object as ResumenProductos) ?? null;
        this.resumenCargando = false;
      },
      error: () => {
        this.resumen = null;
        this.resumenCargando = false;
      }
    });
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.totalCoinciden / this.tamano));
  }

  get hayPaginaAnterior(): boolean {
    return this.pagina > 0;
  }

  get hayPaginaSiguiente(): boolean {
    return this.pagina + 1 < this.totalPaginas;
  }

  cambiarPagina(delta: number): void {
    const destino = this.pagina + delta;
    if (destino < 0 || destino >= this.totalPaginas) {
      return;
    }
    this.pagina = destino;
    this.cargar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  alBuscar(): void {
    this.pagina = 0;
    this.cargar();
  }

  cambiarVista(v: 'precios' | 'costos' | 'tarjetas'): void {
    this.vista = v;
    localStorage.setItem('productos-vista', v);
  }

  private vistaInicial(): 'precios' | 'costos' | 'tarjetas' {
    const guardada = localStorage.getItem('productos-vista');
    if (guardada === 'precios' || guardada === 'costos' || guardada === 'tarjetas') {
      return guardada;
    }
    return window.innerWidth <= 760 ? 'tarjetas' : 'precios';
  }

  costoTotal(p: Producto): number | null {
    if (p.stock == null || p.costoReferencia == null) {
      return null;
    }
    return Number(p.stock) * p.costoReferencia;
  }

  valorStock(p: Producto): number | null {
    if (p.stock == null || p.precioVenta == null) {
      return null;
    }
    return Number(p.stock) * p.precioVenta;
  }

  ganancia(p: Producto): number | null {
    if (p.precioVenta == null || p.costoReferencia == null) {
      return null;
    }
    return p.precioVenta - p.costoReferencia;
  }

  pctCosto(p: Producto): number | null {
    const g = this.ganancia(p);
    if (g == null || !p.costoReferencia) {
      return null;
    }
    return Math.round(g / p.costoReferencia * 100);
  }

  margenStock(p: Producto): number | null {
    if (p.stock == null || p.precioVenta == null || p.costoReferencia == null) {
      return null;
    }
    return (p.precioVenta - p.costoReferencia) * Number(p.stock);
  }

  get fueraCosto(): number {
    return this.resumen?.sinCosto ?? 0;
  }

  get fueraPrecio(): number {
    return this.resumen?.sinPrecio ?? 0;
  }

  get fueraGanancia(): number {
    return this.resumen?.sinGanancia ?? 0;
  }

  elegirCategoria(c: string): void {
    this.categoria = c;
    this.pagina = 0;
    this.cargar();
  }

  todas = COLOR_TODAS;

  colorCat(i: number): string {
    return colorCategoria(this.exigeTalla, i);
  }

  alternarSinStock(): void {
    this.soloSinStock = !this.soloSinStock;
    this.pagina = 0;
    this.cargar();
  }

  alternarSinPrecio(): void {
    this.soloSinPrecio = !this.soloSinPrecio;
    this.pagina = 0;
    this.cargar();
  }

  abrirFicha(p: Producto): void {
    this.reciboVenta = null;
    this.reciboCompra = null;
    this.movimientosService.kardex(p.idProducto!).subscribe({
      next: (resp: MensajeResponse) => {
        const k = resp.object as Kardex;
        this.ficha = { producto: k.producto, movimientos: (k.movimientos ?? []).slice(-20).reverse() };
        this.nuevoPrecio = k.producto.precioVenta ?? null;
        this.nuevoCosto = k.producto.costoReferencia ?? null;
        this.errorPrecio = '';
        this.avisoPrecio = '';
      },
      error: (e) => {
        this.error = this.mensajeError(e);
      }
    });
  }

  cerrarFicha(): void {
    this.ficha = null;
  }

  gananciaLineas(lineas: Movimiento[]): string {
    if (lineas.some(m => m.precioUnitario == null || m.costoUnitario == null)) {
      return 'faltan costos';
    }
    const g = lineas.reduce((a, m) => a + Number(m.cantidad) * (m.precioUnitario! - m.costoUnitario!), 0);
    return 'S/ ' + g.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  abrirDoc(m: Movimiento): void {
    if (m.idVenta != null) {
      this.movimientosService.verVenta(m.idVenta).subscribe({
        next: (r) => {
          this.reciboVenta = r;
        }
      });
    } else if (m.idCompra != null) {
      this.movimientosService.verCompra(m.idCompra).subscribe({
        next: (r) => {
          this.reciboCompra = r;
        }
      });
    }
  }

  get gananciaPrevia(): { texto: string; mala: boolean } {
    if (this.nuevoPrecio == null || this.nuevoCosto == null) {
      return { texto: 'falta el precio o el costo', mala: false };
    }
    const g = this.nuevoPrecio - this.nuevoCosto;
    const pct = this.nuevoCosto > 0 ? ` (${Math.round(g / this.nuevoCosto * 100)}% s/ costo)` : '';
    return { texto: `S/ ${g.toFixed(2)}${pct}`, mala: g < 0 };
  }

  guardandoPrecio = false;

  guardarPrecioCosto(): void {
    this.errorPrecio = '';
    this.avisoPrecio = '';
    if (!this.ficha?.producto.idProducto || this.guardandoPrecio) {
      return;
    }
    this.guardandoPrecio = true;
    const id = this.ficha.producto.idProducto;
    this.productosService.actualizarPrecioCosto(id, this.nuevoPrecio, this.nuevoCosto).subscribe({
      next: () => {
        this.guardandoPrecio = false;
        this.cargar();
        this.abrirFicha({ idProducto: id } as Producto);
        this.toast.mostrar('Guardado');
      },
      error: (e) => {
        this.guardandoPrecio = false;
        this.errorPrecio = this.mensajeError(e);
      }
    });
  }

  abrirPreciosPrenda(): void {
    if (!this.categoria) {
      return;
    }
    this.errorPrenda = '';
    this.avisoPrenda = '';
    this.mismoPrecio = null;
    this.mismoCosto = null;
    this.productosService.buscar(this.idLocal, '', this.categoria, false, 0, 50).subscribe({
      next: (resp: MensajeResponse) => {
        const r = resp.object as { items: Producto[] };
        this.prenda = (r.items ?? []).map(p => ({
          id: p.idProducto!,
          codigo: p.codigo,
          nombre: p.nombre,
          talla: p.talla ?? null,
          stock: p.stock,
          precio: p.precioVenta ?? null,
          costo: p.costoReferencia ?? null
        }));
      },
      error: (e) => {
        this.error = this.mensajeError(e);
      }
    });
  }

  cerrarPrenda(): void {
    this.prenda = null;
  }

  aplicarATodas(): void {
    if (!this.prenda) {
      return;
    }
    for (const t of this.prenda) {
      if (this.mismoPrecio != null) {
        t.precio = this.mismoPrecio;
      }
      if (this.mismoCosto != null) {
        t.costo = this.mismoCosto;
      }
    }
  }

  guardandoPrenda = false;

  guardarPrenda(): void {
    this.errorPrenda = '';
    this.avisoPrenda = '';
    if (!this.prenda || this.guardandoPrenda) {
      return;
    }
    this.guardandoPrenda = true;
    const lineas = this.prenda
      .filter(t => t.precio != null || t.costo != null)
      .map(t => ({ idProducto: t.id, precioVenta: t.precio, costoReferencia: t.costo }));
    if (!lineas.length) {
      this.guardandoPrenda = false;
      this.errorPrenda = 'No hay precios que guardar.';
      return;
    }
    this.productosService.actualizarPreciosCostos(lineas).subscribe({
      next: () => {
        this.guardandoPrenda = false;
        const bajos = this.prenda!.filter(t => t.precio != null && t.costo != null && t.precio < t.costo).length;
        this.cerrarPrenda();
        this.cargar();
        this.toast.mostrar(bajos ? `Precios guardados. Ojo: ${bajos} con precio menor que el costo.` : 'Precios guardados');
      },
      error: (e) => {
        this.guardandoPrenda = false;
        this.errorPrenda = this.mensajeError(e);
      }
    });
  }

  catSel = '';
  nuevaCat = '';
  guardandoFicha = false;
  serieInfo = '';
  prefijoSerie = '';
  serieSiguiente: number | null = null;
  serieAncho = 2;
  esAdmin = false;
  mostrandoImport = false;
  impOrigen: 'UNIFORMES' | 'RELIGIOSA' = 'UNIFORMES';
  impArchivo: File | null = null;
  impPrevia: {
    archivo: string; totalFilas: number; nuevas: number; ajustesEntrada: number;
    ajustesSalida: number; sinCambios: number; errores: number;
    items: { fila: number; codigo: string; nombre: string; accion: string; mensaje: string }[];
  } | null = null;
  impReporte: {
    creadas: number; ajustadas: number; sinCambios: number; errores: number;
    items: { fila: number; codigo: string; nombre: string; resultado: string; mensaje: string }[];
  } | null = null;
  impError = '';
  cargandoImport = false;
  @ViewChild('archivoInput') archivoInput?: ElementRef<HTMLInputElement>;

  nuevaFicha(): void {
    this.editandoId = null;
    this.form = { codigo: '', nombre: '', unidad: 'UND', activo: true };
    this.catSel = '';
    this.nuevaCat = '';
    this.serieInfo = '';
    this.prefijoSerie = '';
    this.serieSiguiente = null;
    this.mostrandoFormulario = true;
    this.aviso = '';
  }

  elegirCategoriaForm(): void {
    if (this.editandoId) {
      if (this.catSel === '__NUEVA__') {
        this.form.tipo = '';
      } else {
        this.form.tipo = this.catSel || null;
      }
      return;
    }
    this.form.nombre = '';
    this.form.codigo = '';
    this.serieInfo = '';
    this.prefijoSerie = '';
    this.serieSiguiente = null;
    if (this.catSel === '__NUEVA__') {
      this.form.tipo = '';
      if (this.nuevaCat.trim()) {
        this.pedirSerie(this.nuevaCat.trim());
      }
      return;
    }
    this.form.tipo = this.catSel || null;
    if (!this.catSel) {
      return;
    }
    this.form.nombre = this.catSel;
    this.pedirSerie(this.catSel);
  }

  nuevaCatCambio(): void {
    if (this.editandoId || this.catSel !== '__NUEVA__') {
      return;
    }
    this.form.tipo = this.nuevaCat.trim() || null;
    this.form.nombre = '';
    this.form.codigo = '';
    this.serieInfo = '';
    this.prefijoSerie = '';
    this.serieSiguiente = null;
    if (this.nuevaCat.trim().length >= 2) {
      this.pedirSerie(this.nuevaCat.trim());
    }
  }

  prefijoCambio(): void {
    const p = this.prefijoSerie.trim().toUpperCase();
    if (!p || this.serieSiguiente == null) {
      return;
    }
    this.prefijoSerie = p;
    this.form.codigo = `${p}-${String(this.serieSiguiente).padStart(this.serieAncho, '0')}`;
  }

  private pedirSerie(categoria: string): void {
    this.productosService.siguienteCodigo(this.idLocal, categoria).subscribe({
      next: (resp: MensajeResponse) => {
        const s = resp.object as { prefijo?: string | null; siguiente?: number | null; codigo?: string | null; nuevaSerie?: boolean };
        if (s?.codigo) {
          this.form.codigo = s.codigo;
          this.prefijoSerie = s.prefijo ?? '';
          this.serieSiguiente = s.siguiente ?? null;
          const parteNum = s.codigo.split('-').pop() ?? '';
          this.serieAncho = parteNum.replace(/\D/g, '').length || 2;
          this.serieInfo = s.nuevaSerie
            ? `Serie nueva: prefijo sugerido ${s.prefijo} (editable abajo)`
            : `Serie ${s.prefijo} · siguiente ${s.codigo}`;
        } else {
          this.error = 'No se pudo proponer código: respuesta vacía.';
        }
      },
      error: (e) => {
        this.error = 'No se pudo proponer código: ' + this.mensajeError(e);
      }
    });
  }

  editarDesdeFicha(): void {
    if (!this.ficha) {
      return;
    }
    const p = this.ficha.producto;
    this.productosService.getProducto(p.idProducto!).subscribe({
      next: (llena) => {
        this.editandoId = llena.idProducto ?? null;
        this.form = { ...llena, stockInicial: null };
        this.nuevaCat = '';
        this.catSel = (llena.tipo && this.categorias.includes(llena.tipo)) ? llena.tipo : '__NUEVA__';
        if (this.catSel === '__NUEVA__') {
          this.nuevaCat = llena.tipo ?? '';
        }
        this.mostrandoFormulario = true;
        this.ficha = null;
      },
      error: (e) => {
        this.error = this.mensajeError(e);
      }
    });
  }

  guardar(): void {
    this.error = '';
    if (this.catSel === '__NUEVA__') {
      this.form.tipo = this.nuevaCat.trim() || null;
    }
    if (!this.form.tipo?.trim()) {
      this.error = 'Elige la categoría primero.';
      return;
    }
    if (this.guardandoFicha) {
      return;
    }
    this.guardandoFicha = true;
    this.form.idLocal = this.idLocal;
    const llamada = this.editandoId
      ? this.productosService.actualizar({ ...this.form, idProducto: this.editandoId })
      : this.productosService.guardar(this.form);
    llamada.subscribe({
      next: (resp) => {
        this.guardandoFicha = false;
        this.aviso = resp.mensaje;
        this.toast.mostrar(resp.mensaje);
        this.mostrandoFormulario = false;
        this.cargar();
      },
      error: (e) => {
        this.guardandoFicha = false;
        this.error = this.mensajeError(e);
      }
    });
  }

  eliminarDesdeFicha(): void {
    if (!this.ficha?.producto.idProducto) {
      return;
    }
    const codigo = this.ficha.producto.codigo;
    if (!confirm(`¿Eliminar ${codigo}? No se puede si ya tiene movimientos.`)) {
      return;
    }
    const id = this.ficha.producto.idProducto;
    this.productosService.eliminar(id).subscribe({
      next: (resp) => {
        this.aviso = resp.mensaje;
        this.ficha = null;
        this.cargar();
      },
      error: (e) => {
        this.error = this.mensajeError(e);
      }
    });
  }

  abrirImport(): void {
    this.mostrandoImport = true;
    this.impOrigen = this.exigeTalla ? 'UNIFORMES' : 'RELIGIOSA';
    this.impArchivo = null;
    this.impPrevia = null;
    this.impReporte = null;
    this.impError = '';
    this.limpiarInputArchivo();
  }

  cerrarImport(): void {
    this.resetearImport();
  }

  private resetearImport(): void {
    this.mostrandoImport = false;
    this.impArchivo = null;
    this.impPrevia = null;
    this.impReporte = null;
    this.impError = '';
    this.limpiarInputArchivo();
  }

  private limpiarInputArchivo(): void {
    if (this.archivoInput) {
      this.archivoInput.nativeElement.value = '';
    }
  }

  elegirArchivo(ev: Event): void {
    this.impError = '';
    this.impPrevia = null;
    this.impReporte = null;
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    if (!archivo) {
      this.impArchivo = null;
      return;
    }
    if (!archivo.name.toLowerCase().endsWith('.xlsx')) {
      this.impError = 'El archivo debe ser .xlsx';
      this.impArchivo = null;
      return;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      this.impError = 'El archivo supera los 10 MB';
      this.impArchivo = null;
      return;
    }
    this.impArchivo = archivo;
  }

  vistaPrevia(): void {
    this.impError = '';
    if (!this.impArchivo || this.cargandoImport) {
      return;
    }
    this.cargandoImport = true;
    this.productosService.importarExcel(this.idLocal, this.impOrigen, this.impArchivo, true).subscribe({
      next: (resp: MensajeResponse) => {
        this.cargandoImport = false;
        this.impPrevia = resp.object as NonNullable<ProductosComponent['impPrevia']>;
        this.impReporte = null;
      },
      error: (e) => {
        this.cargandoImport = false;
        this.impError = this.mensajeError(e);
      }
    });
  }

  confirmar(): void {
    this.impError = '';
    if (!this.impArchivo || !this.impPrevia || this.cargandoImport) {
      return;
    }
    this.cargandoImport = true;
    this.productosService.importarExcel(this.idLocal, this.impOrigen, this.impArchivo, false).subscribe({
      next: (resp: MensajeResponse) => {
        this.cargandoImport = false;
        this.impReporte = resp.object as NonNullable<ProductosComponent['impReporte']>;
        this.impPrevia = null;
        this.impArchivo = null;
        this.limpiarInputArchivo();
        this.cargar();
        this.cargarContexto();
        this.toast.mostrar(resp.mensaje);
      },
      error: (e) => {
        this.cargandoImport = false;
        this.impError = this.mensajeError(e);
      }
    });
  }

  textoAccion(accion: string): string {
    switch (accion) {
      case 'CREAR': return 'Crear';
      case 'AJUSTE_ENTRADA': return 'Ajuste +';
      case 'AJUSTE_SALIDA': return 'Ajuste −';
      case 'SIN_CAMBIOS': return 'Sin cambios';
      default: return 'Error';
    }
  }

  claseAccion(accion: string): string {
    switch (accion) {
      case 'CREAR': return 'acc-bien';
      case 'AJUSTE_ENTRADA':
      case 'AJUSTE_SALIDA': return 'acc-ajuste';
      case 'ERROR': return 'acc-mal';
      default: return '';
    }
  }

  get ajustesPrevia(): number {
    return (this.impPrevia?.ajustesEntrada ?? 0) + (this.impPrevia?.ajustesSalida ?? 0);
  }

  get cambiosPrevia(): number {
    return (this.impPrevia?.nuevas ?? 0) + this.ajustesPrevia;
  }

  get erroresReporte(): { fila: number; codigo: string; mensaje: string }[] {
    return (this.impReporte?.items ?? []).filter(i => i.resultado === 'ERROR').slice(0, 50);
  }

  get erroresPrevia(): { fila: number; codigo: string; mensaje: string }[] {
    return (this.impPrevia?.items ?? []).filter(i => i.accion === 'ERROR').slice(0, 50);
  }

  private mensajeError(e: unknown): string {
    const err = e as { error?: MensajeResponse | string };
    if (typeof err?.error === 'string') {
      return err.error;
    }
    return err?.error?.mensaje ?? 'Algo falló. Prueba de nuevo.';
  }
}
