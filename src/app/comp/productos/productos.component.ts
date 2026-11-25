import { DecimalPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Producto, UnidadMedida } from '../../model/producto';
import { AuthService } from '../../service/auth.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

const UNIDADES: { valor: UnidadMedida; etiqueta: string }[] = [
  { valor: 'UND', etiqueta: 'Unidad' },
  { valor: 'KG', etiqueta: 'Kilogramo' },
  { valor: 'LT', etiqueta: 'Litro' },
  { valor: 'GALON', etiqueta: 'Galón' },
  { valor: 'COSTAL', etiqueta: 'Costal' }
];

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink],
  templateUrl: './productos.component.html',
  styleUrl: './productos.component.css'
})
export class ProductosComponent implements OnInit {
  productos: Producto[] = [];
  unidades = UNIDADES;
  filtro = '';
  incluirInactivos = false;
  pagina = 1;
  porPagina = 10;
  cargando = false;
  guardando = false;
  formAbierto = false;
  editando: Producto | null = null;
  error = '';
  form = this.formVacio();

  constructor(
    public auth: AuthService,
    private productosService: ProductoService,
    private toast: ToastService
  ) { }

  get admin(): boolean {
    return this.auth.esAdmin();
  }

  get visibles(): Producto[] {
    const texto = this.filtro.trim().toLowerCase();
    const verInactivos = this.admin && this.incluirInactivos;
    return this.productos.filter(p =>
      (verInactivos || p.activo) && (!texto || p.nombre.toLowerCase().includes(texto))
    );
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.visibles.length / this.porPagina));
  }

  /** La lista se pagina de a diez: con el catálogo real, 46 fichas no se leen de un tirón. */
  get paginados(): Producto[] {
    const pagina = Math.min(this.pagina, this.totalPaginas);
    const desde = (pagina - 1) * this.porPagina;
    return this.visibles.slice(desde, desde + this.porPagina);
  }

  get rango(): string {
    if (!this.visibles.length) {
      return '0 de 0';
    }
    const pagina = Math.min(this.pagina, this.totalPaginas);
    const desde = (pagina - 1) * this.porPagina + 1;
    const hasta = Math.min(desde + this.porPagina - 1, this.visibles.length);
    return `${desde} a ${hasta} de ${this.visibles.length}`;
  }

  cambiarPagina(delta: number): void {
    this.pagina = Math.min(Math.max(1, this.pagina + delta), this.totalPaginas);
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.productosService.listar(true).subscribe({
      next: (lista) => {
        this.productos = lista;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo guardar. Probá de nuevo.');
      }
    });
  }

  nuevo(): void {
    this.editando = null;
    this.form = this.formVacio();
    this.formAbierto = true;
    this.error = '';
  }

  editar(p: Producto): void {
    this.editando = p;
    this.form = {
      nombre: p.nombre,
      unidad: p.unidad,
      stockMinimo: Number(p.stockMinimo),
      controlaVencimiento: p.controlaVencimiento,
      unaPorArea: p.unaPorArea,
      descuentaAlTerminar: p.descuentaAlTerminar
    };
    this.formAbierto = true;
    this.error = '';
  }

  cancelar(): void {
    this.formAbierto = false;
    this.editando = null;
    this.error = '';
  }

  guardar(): void {
    const nombre = this.form.nombre.trim();
    if (!nombre || this.guardando) {
      this.error = 'El nombre es obligatorio.';
      return;
    }
    this.guardando = true;
    this.error = '';
    const cuerpo: Producto = {
      nombre,
      unidad: this.form.unidad,
      stockMinimo: Number(this.form.stockMinimo) || 0,
      controlaVencimiento: this.form.controlaVencimiento,
      unaPorArea: this.form.unaPorArea,
      descuentaAlTerminar: this.form.descuentaAlTerminar,
      activo: true
    };
    const pedido = this.editando
      ? this.productosService.actualizar({ ...cuerpo, idProducto: this.editando.idProducto })
      : this.productosService.crear(cuerpo);
    pedido.subscribe({
      next: (guardado) => {
        this.guardando = false;
        this.formAbierto = false;
        this.editando = null;
        this.toast.mostrar(`Producto ${guardado.nombre} guardado`);
        this.cargar();
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo guardar. Probá de nuevo.');
      }
    });
  }

  alternar(p: Producto): void {
    if (!p.idProducto) {
      return;
    }
    this.productosService.cambiarActivo(p.idProducto, !p.activo).subscribe({
      next: (guardado) => {
        this.toast.mostrar(guardado.activo
          ? `${guardado.nombre} reactivado`
          : `${guardado.nombre} dado de baja`);
        this.cargar();
      },
      error: (e) => {
        this.error = mensajeError(e, 'No se pudo guardar. Probá de nuevo.');
      }
    });
  }

  etiquetaUnidad(u: UnidadMedida): string {
    return UNIDADES.find(x => x.valor === u)?.etiqueta ?? u;
  }

  private formVacio() {
    return {
      nombre: '',
      unidad: 'UND' as UnidadMedida,
      stockMinimo: 0,
      controlaVencimiento: false,
      unaPorArea: false,
      descuentaAlTerminar: false
    };
  }

}
