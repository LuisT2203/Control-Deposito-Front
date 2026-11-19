import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Area, TipoArea } from '../../model/area';
import { Producto } from '../../model/producto';
import { Responsable } from '../../model/responsable';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
import { ProductoService } from '../../service/producto.service';
import { ResponsableService } from '../../service/responsable.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

const TIPOS: { valor: TipoArea; etiqueta: string }[] = [
  { valor: 'BANO', etiqueta: 'Baño' },
  { valor: 'COCINA', etiqueta: 'Cocina' },
  { valor: 'ENFERMERIA', etiqueta: 'Enfermería' },
  { valor: 'COSMETOLOGIA', etiqueta: 'Cosmetología' },
  { valor: 'OTRO', etiqueta: 'Otro' }
];

@Component({
  selector: 'app-areas',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './areas.component.html',
  styleUrl: './areas.component.css'
})
export class AreasComponent implements OnInit {
  areas: Area[] = [];
  responsables: Responsable[] = [];
  productos: Producto[] = [];
  tipos = TIPOS;

  filtro = '';
  incluirInactivas = false;
  cargando = false;
  guardando = false;
  formAbierto = false;
  editando: Area | null = null;
  error = '';

  form = this.formVacio();

  nuevoResponsable = '';
  guardandoResponsable = false;
  errorResponsable = '';
  editandoResponsable: Responsable | null = null;
  nombreResponsable = '';

  constructor(
    public auth: AuthService,
    private areasService: AreaService,
    private responsablesService: ResponsableService,
    private productosService: ProductoService,
    private toast: ToastService
  ) { }

  get admin(): boolean {
    return this.auth.esAdmin();
  }

  get visibles(): Area[] {
    const texto = this.filtro.trim().toLowerCase();
    return this.areas.filter(a => {
      if (!this.incluirInactivas && !a.activo) {
        return false;
      }
      if (!texto) {
        return true;
      }
      return a.nombre.toLowerCase().includes(texto)
        || (a.responsable ?? '').toLowerCase().includes(texto)
        || (a.numero ?? '').toLowerCase().includes(texto);
    });
  }

  get responsablesActivos(): Responsable[] {
    return this.responsables.filter(r => r.activo);
  }

  /**
   * Para el formulario: los activos y, si se está editando un área cuyo
   * responsable quedó inactivo, también ese, para no perderlo al guardar.
   */
  get responsablesDisponibles(): Responsable[] {
    const activos = this.responsables.filter(r => r.activo);
    const actual = this.editando
      ? this.responsables.find(r => r.idResponsable === this.editando?.idResponsable)
      : undefined;
    return actual && !actual.activo ? [...activos, actual] : activos;
  }

  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.areasService.listar(true).subscribe({
      next: (lista) => {
        this.areas = lista;
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudieron cargar las áreas.');
      }
    });
  }

  cargarCatalogos(): void {
    this.responsablesService.listar(true).subscribe({
      next: (lista) => this.responsables = lista,
      error: () => undefined
    });
    this.productosService.listar(false).subscribe({
      next: (lista) => this.productos = lista,
      error: () => undefined
    });
  }

  nuevo(): void {
    this.editando = null;
    this.form = this.formVacio();
    this.form.idResponsable = this.responsablesActivos[0]?.idResponsable ?? 0;
    this.formAbierto = true;
    this.error = '';
  }

  editar(area: Area): void {
    this.editando = area;
    this.form = {
      nombre: area.nombre,
      tipo: area.tipo,
      numero: area.numero ?? '',
      idResponsable: area.idResponsable,
      idsProductos: [...area.idsProductos]
    };
    this.formAbierto = true;
    this.error = '';
  }

  cancelar(): void {
    this.formAbierto = false;
    this.editando = null;
    this.error = '';
  }

  tieneProducto(id?: number): boolean {
    return id !== undefined && this.form.idsProductos.includes(id);
  }

  alternarProducto(id?: number): void {
    if (id === undefined) {
      return;
    }
    this.form.idsProductos = this.tieneProducto(id)
      ? this.form.idsProductos.filter(x => x !== id)
      : [...this.form.idsProductos, id];
  }

  guardar(): void {
    const nombre = this.form.nombre.trim();
    if (!nombre || this.guardando) {
      this.error = 'El nombre del área es obligatorio.';
      return;
    }
    if (!this.form.idResponsable) {
      this.error = 'Elegí un responsable.';
      return;
    }
    this.guardando = true;
    this.error = '';
    const cuerpo: Area = {
      nombre,
      tipo: this.form.tipo,
      numero: this.form.numero.trim() || null,
      idResponsable: Number(this.form.idResponsable),
      idsProductos: [...this.form.idsProductos],
      activo: true
    };
    const pedido = this.editando
      ? this.areasService.actualizar({ ...cuerpo, idArea: this.editando.idArea })
      : this.areasService.crear(cuerpo);
    pedido.subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.formAbierto = false;
        this.editando = null;
        this.toast.mostrar(`Área ${guardada.nombre} guardada`);
        this.cargar();
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo guardar el área.');
      }
    });
  }

  alternar(area: Area): void {
    if (!area.idArea) {
      return;
    }
    this.areasService.cambiarActivo(area.idArea, !area.activo).subscribe({
      next: (guardada) => {
        this.toast.mostrar(guardada.activo
          ? `${guardada.nombre} reactivada`
          : `${guardada.nombre} desactivada`);
        this.cargar();
      },
      error: (e) => {
        this.error = mensajeError(e, 'No se pudo cambiar el estado del área.');
      }
    });
  }

  etiquetaTipo(tipo: TipoArea): string {
    return TIPOS.find(t => t.valor === tipo)?.etiqueta ?? tipo;
  }

  nombresProductos(area: Area): string[] {
    return area.idsProductos
      .map(id => this.productos.find(p => p.idProducto === id)?.nombre)
      .filter((nombre): nombre is string => !!nombre);
  }

  agregarResponsable(): void {
    const nombre = this.nuevoResponsable.trim();
    if (!nombre || this.guardandoResponsable) {
      return;
    }
    this.guardandoResponsable = true;
    this.errorResponsable = '';
    this.responsablesService.crear(nombre).subscribe({
      next: (creado) => {
        this.guardandoResponsable = false;
        this.nuevoResponsable = '';
        this.toast.mostrar(`Responsable ${creado.nombre} agregado`);
        this.cargarCatalogos();
      },
      error: (e) => {
        this.guardandoResponsable = false;
        this.errorResponsable = mensajeError(e, 'No se pudo agregar el responsable.');
      }
    });
  }

  empezarEdicionResponsable(responsable: Responsable): void {
    this.editandoResponsable = responsable;
    this.nombreResponsable = responsable.nombre;
    this.errorResponsable = '';
  }

  cancelarEdicionResponsable(): void {
    this.editandoResponsable = null;
    this.nombreResponsable = '';
  }

  guardarResponsable(): void {
    const nombre = this.nombreResponsable.trim();
    if (!this.editandoResponsable || !nombre) {
      return;
    }
    this.guardandoResponsable = true;
    this.errorResponsable = '';
    this.responsablesService.actualizar({ ...this.editandoResponsable, nombre }).subscribe({
      next: (guardado) => {
        this.guardandoResponsable = false;
        this.editandoResponsable = null;
        this.nombreResponsable = '';
        this.toast.mostrar(`Responsable ${guardado.nombre} guardado`);
        this.cargarCatalogos();
        this.cargar();
      },
      error: (e) => {
        this.guardandoResponsable = false;
        this.errorResponsable = mensajeError(e, 'No se pudo guardar el responsable.');
      }
    });
  }

  alternarResponsable(responsable: Responsable): void {
    if (!responsable.idResponsable) {
      return;
    }
    this.responsablesService.cambiarActivo(responsable.idResponsable, !responsable.activo).subscribe({
      next: (guardado) => {
        this.toast.mostrar(guardado.activo
          ? `${guardado.nombre} reactivado`
          : `${guardado.nombre} desactivado`);
        this.cargarCatalogos();
      },
      error: (e) => {
        this.errorResponsable = mensajeError(e, 'No se pudo cambiar el estado del responsable.');
      }
    });
  }

  private formVacio() {
    return {
      nombre: '',
      tipo: 'BANO' as TipoArea,
      numero: '',
      idResponsable: 0,
      idsProductos: [] as number[]
    };
  }
}
