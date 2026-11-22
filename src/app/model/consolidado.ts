import { UnidadMedida } from './producto';

/** Una fila del consolidado por producto (ECUS-13). */
export interface ConsolidadoProducto {
  idProducto: number;
  producto: string;
  unidad: UnidadMedida;
  entregado: number;
  devuelto: number;
  neto: number;
  /** Costo de lo entregado con el costo del lote (RN13). */
  costo: number;
  netoMesAnterior: number;
  variacion: number;
  /** Nulo cuando el mes anterior no tuvo consumo. */
  variacionPorcentaje?: number | null;
}

/** Una fila del consolidado por área. */
export interface ConsolidadoArea {
  idArea: number;
  area: string;
  entregado: number;
  devuelto: number;
  /** Neto: entregado menos devuelto. */
  cantidad: number;
  diasPromedio?: number | null;
  periodos: number;
}

export interface Consolidado {
  mes: string;
  desde: string;
  hasta: string;
  totalEntregado: number;
  totalDevuelto: number;
  totalNeto: number;
  totalGasto: number;
  totalNetoMesAnterior: number;
  totalGastoMesAnterior: number;
  entregas: number;
  productos: ConsolidadoProducto[];
  areas: ConsolidadoArea[];
}
