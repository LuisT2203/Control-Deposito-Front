import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { forkJoin, of } from 'rxjs';
import { Area, TipoArea } from '../../model/area';
import { Persona } from '../../model/persona';
import { Producto } from '../../model/producto';
import { AreaService } from '../../service/area.service';
import { PersonaService } from '../../service/persona.service';
import { ProductoService } from '../../service/producto.service';
import { ToastService } from '../../service/toast.service';
import { mensajeError } from '../../utils/mensaje-error';

const TIPOS: { valor: TipoArea; etiqueta: string }[] = [
  { valor: 'BANO', etiqueta: 'Baño' },
  { valor: 'COCINA', etiqueta: 'Cocina' },
  { valor: 'ENFERMERIA', etiqueta: 'Enfermería' },
  { valor: 'COSMETOLOGIA', etiqueta: 'Cosmetología' },
  { valor: 'OTRO', etiqueta: 'Otro' }
];

/** Alta y edición de un área en su propia pantalla. */
@Component({
  selector: 'app-area-form',
  standalone: true,
  imports: [FormsModule, RouterLink, NgSelectModule],
  templateUrl: './area-form.component.html',
  styleUrl: './area-form.component.css'
})
export class AreaFormComponent implements OnInit {

  idArea: number | null = null;
  personas: Persona[] = [];
  productos: Producto[] = [];
  tipos = TIPOS;
  cargando = true;
  guardando = false;
  error = '';

  form = this.formVacio();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private areasService: AreaService,
    private personasService: PersonaService,
    private productosService: ProductoService,
    private toast: ToastService
  ) { }

  get editando(): boolean {
    return this.idArea !== null;
  }

  get titulo(): string {
    return this.editando ? 'Editar área' : 'Nueva área';
  }

  get personasDisponibles(): Persona[] {
    const activos = this.personas.filter(persona => persona.activo);
    const actual = this.personas.find(persona => persona.idPersona === this.form.idPersona);
    return actual && !actual.activo ? [...activos, actual] : activos;
  }

  get productosDisponibles(): Producto[] {
    return this.disponibles;
  }

  /** Lista estable para el multi-select: no se recalcula en cada ciclo. */
  private disponibles: Producto[] = [];

  private construirDisponibles(): void {
    this.disponibles = this.productos.filter(producto => producto.activo
      || this.form.idsProductos.includes(producto.idProducto!));
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.idArea = Number.isInteger(id) && id > 0 ? id : null;
    const area$ = this.idArea ? this.areasService.listarId(this.idArea) : of(null);

    forkJoin({
      personas: this.personasService.listar(true),
      productos: this.productosService.listar(true),
      area: area$
    }).subscribe({
      next: ({ personas, productos, area }) => {
        this.personas = personas;
        this.productos = productos;
        this.cargando = false;
        if (area) {
          this.form = {
            nombre: area.nombre,
            tipo: area.tipo,
            numero: area.numero ?? '',
            idPersona: area.idPersona,
            idsProductos: [...area.idsProductos]
          };
        } else {
          this.form.idPersona = personas.find(persona => persona.activo)?.idPersona ?? 0;
        }
        this.construirDisponibles();
      },
      error: (e) => {
        this.cargando = false;
        this.error = mensajeError(e, 'No se pudo cargar el área.');
      }
    });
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
    const pedido = this.idArea
      ? this.areasService.actualizar({ ...cuerpo, idArea: this.idArea })
      : this.areasService.crear(cuerpo);
    pedido.subscribe({
      next: (guardada) => {
        this.guardando = false;
        this.toast.mostrar(`Área ${guardada.nombre} guardada`);
        this.router.navigate(['/areas']);
      },
      error: (e) => {
        this.guardando = false;
        this.error = mensajeError(e, 'No se pudo guardar el área.');
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/areas']);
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
