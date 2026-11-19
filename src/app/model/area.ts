export type TipoArea = 'BANO' | 'COCINA' | 'ENFERMERIA' | 'COSMETOLOGIA' | 'OTRO';

export interface Area {
  idArea?: number;
  nombre: string;
  tipo: TipoArea;
  numero?: string | null;
  idResponsable: number;
  responsable?: string;
  activo: boolean;
  idsProductos: number[];
  actualizadoEn?: string;
  actualizadoPor?: string;
}
