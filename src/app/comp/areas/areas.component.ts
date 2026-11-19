import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Area, TipoArea } from '../../model/area';
import { Producto } from '../../model/producto';
import { Persona } from '../../model/persona';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
import { ProductoService } from '../../service/producto.service';
import { PersonaService } from '../../service/persona.service';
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
  personas: Persona[] = [];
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

  nuevaPersona = '';
  guardandoPersona = false;
  errorPersona = '';
  editandoPersona: Persona | null = null;
  nombrePersona = '';

  constructor(
    public auth: AuthService,
    private areasService: AreaService,
    private personasService: PersonaService,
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
        || (a.persona ?? '').toLowerCase().includes(texto)
        || (a.numero ?? '').toLowerCase().includes(texto);
    });
  }

  get personasActivas(): Persona[] {
    return this.personas.filter(p => p.activo);
  }

  /**
   * Para el formulario: los activos y, si se está editando un área cuya
   * persona a cargo quedó inactiva, también esa, para no perderla al guardar.
   */
  get personasDisponibles(): Persona[] {
    const activos = this.personas.filter(p => p.activo);
    const actual = this.editando
      ? this.personas.find(p => p.idPersona === this.editando?.idPersona)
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
    this.personasService.listar(true).subscribe({
      next: (lista) => this.personas = lista,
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
    this.form.idPersona = this.personasActivas[0]?.idPersona ?? 0;
    this.formAbierto = true;
    this.error = '';
  }

  editar(area: Area): void {
    this.editando = area;
    this.form = {
      nombre: area.nombre,
      tipo: area.tipo,
      numero: area.numero ?? '',
      idPersona: area.idPersona,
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
    if (!this.form.idPersona) {
      this.error = 'Elegí quién tiene el área a cargo.';
      return;
    }
    this.guardando = true;
    this.error = '';
    const cuerpo: Area = {
      nombre,
      tipo: this.form.tipo,
      numero: this.form.numero.trim() || null,
      idPersona: Number(this.form.idPersona),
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

  agregarPersona(): void {
    const nombre = this.nuevaPersona.trim();
    if (!nombre || this.guardandoPersona) {
      return;
    }
    this.guardandoPersona = true;
    this.errorPersona = '';
    this.personasService.crear(nombre).subscribe({
      next: (creado) => {
        this.guardandoPersona = false;
        this.nuevaPersona = '';
        this.toast.mostrar(`Persona ${creado.nombre} agregada`);
        this.cargarCatalogos();
      },
      error: (e) => {
        this.guardandoPersona = false;
        this.errorPersona = mensajeError(e, 'No se pudo agregar a la persona.');
      }
    });
  }

  empezarEdicionPersona(persona: Persona): void {
    this.editandoPersona = persona;
    this.nombrePersona = persona.nombre;
    this.errorPersona = '';
  }

  cancelarEdicionPersona(): void {
    this.editandoPersona = null;
    this.nombrePersona = '';
  }

  guardarPersona(): void {
    const nombre = this.nombrePersona.trim();
    if (!this.editandoPersona || !nombre) {
      return;
    }
    this.guardandoPersona = true;
    this.errorPersona = '';
    this.personasService.actualizar({ ...this.editandoPersona, nombre }).subscribe({
      next: (guardado) => {
        this.guardandoPersona = false;
        this.editandoPersona = null;
        this.nombrePersona = '';
        this.toast.mostrar(`Persona ${guardado.nombre} guardada`);
        this.cargarCatalogos();
        this.cargar();
      },
      error: (e) => {
        this.guardandoPersona = false;
        this.errorPersona = mensajeError(e, 'No se pudo guardar la persona.');
      }
    });
  }

  alternarPersona(persona: Persona): void {
    if (!persona.idPersona) {
      return;
    }
    this.personasService.cambiarActivo(persona.idPersona, !persona.activo).subscribe({
      next: (guardado) => {
        this.toast.mostrar(guardado.activo
          ? `${guardado.nombre} reactivado`
          : `${guardado.nombre} desactivado`);
        this.cargarCatalogos();
      },
      error: (e) => {
        this.errorPersona = mensajeError(e, 'No se pudo cambiar el estado de la persona.');
      }
    });
  }

  private formVacio() {
    return {
      nombre: '',
      tipo: 'BANO' as TipoArea,
      numero: '',
      idPersona: 0,
      idsProductos: [] as number[]
    };
  }
}
