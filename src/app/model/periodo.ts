import { UnidadMedida } from './producto';

/**
 * Un período de un área y producto. Los días son calendario (D22). El abierto
 * no tiene fin ni días y la pantalla lo muestra «en curso» (RN09).
 */
export interface Periodo {
  idPeriodo: number;
  idArea: number;
  area: string;
  idProducto: number;
  producto: string;
  unidad: UnidadMedida;
  fechaInicio: string;
  fechaFin?: string | null;
  dias?: number | null;
  abierto: boolean;
  motivoCierre?: string | null;
  usuarioCierre?: string | null;
  cantidadEntregada: number;
  cantidadDevuelta: number;
  entregas: number;
}
