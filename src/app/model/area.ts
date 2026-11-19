export type TipoArea = 'BANO' | 'COCINA' | 'ENFERMERIA' | 'COSMETOLOGIA' | 'OTRO';

export interface Area {
  idArea?: number;
  nombre: string;
  tipo: TipoArea;
  numero?: string | null;
  /** Persona del personal a cargo del área (D44). */
  idPersona: number;
  /** Nombre de esa persona, solo de lectura. */
  persona?: string;
  activo: boolean;
  idsProductos: number[];
  actualizadoEn?: string;
  actualizadoPor?: string;
}
