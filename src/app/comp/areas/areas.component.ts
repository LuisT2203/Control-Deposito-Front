import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Area, TipoArea } from '../../model/area';
import { Persona } from '../../model/persona';
import { AreaService } from '../../service/area.service';
import { AuthService } from '../../service/auth.service';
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

/**
 * Listado de áreas y del personal. El alta y la edición viven en una pantalla
 * aparte para no tener que bajar por el listado cada vez que se corrige un área.
 */
@Component({
  selector: 'app-areas',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './areas.component.html',
  styleUrl: './areas.component.css'
})
export class AreasComponent implements OnInit {
  areas: Area[] = [];
  personas: Persona[] = [];
  tipos = TIPOS;

  filtro = '';
  incluirInactivas = false;
  cargando = false;
  error = '';

  nuevaPersona = '';
  guardandoPersona = false;
  errorPersona = '';
  editandoPersona: Persona | null = null;
  nombrePersona = '';

  constructor(
    public auth: AuthService,
    private areasService: AreaService,
    private personasService: PersonaService,
    private toast: ToastService
  ) { }

  get admin(): boolean {
    return this.auth.esAdmin();
  }

  get visibles(): Area[] {
    const texto = this.filtro.trim().toLowerCase();
    return this.areas
      .filter(area => {
        if (!this.incluirInactivas && !area.activo) {
          return false;
        }
        if (!texto) {
          return true;
        }
        return area.nombre.toLowerCase().includes(texto)
          || (area.persona ?? '').toLowerCase().includes(texto)
          || (area.numero ?? '').toLowerCase().includes(texto);
      })
      .sort((a, b) => {
        const peso = this.pesoTipo(a.tipo) - this.pesoTipo(b.tipo);
        if (peso !== 0) {
          return peso;
        }
        // Los baños van por número: sin esto, «Baño 10» cae antes que «Baño 2».
        const na = a.numero ? Number(a.numero) : Number.NaN;
        const nb = b.numero ? Number(b.numero) : Number.NaN;
        if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) {
          return na - nb;
        }
        if (!Number.isNaN(na) && Number.isNaN(nb)) {
          return -1;
        }
        if (Number.isNaN(na) && !Number.isNaN(nb)) {
          return 1;
        }
        return a.nombre.localeCompare(b.nombre, 'es');
      });
  }

  private pesoTipo(tipo: TipoArea): number {
    switch (tipo) {
      case 'BANO': return 0;
      case 'ENFERMERIA': return 1;
      case 'COCINA': return 2;
      case 'COSMETOLOGIA': return 3;
      default: return 4;
    }
  }

  get personasActivas(): Persona[] {
    return this.personas.filter(p => p.activo);
  }

  ngOnInit(): void {
    this.cargarPersonas();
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

  cargarPersonas(): void {
    this.personasService.listar(true).subscribe({
      next: (lista) => this.personas = lista,
      error: () => undefined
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
        this.cargarPersonas();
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
        this.cargarPersonas();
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
        this.cargarPersonas();
      },
      error: (e) => {
        this.errorPersona = mensajeError(e, 'No se pudo cambiar el estado de la persona.');
      }
    });
  }
}
