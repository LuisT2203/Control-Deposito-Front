import { UnidadMedida } from './producto';

/** Un producto activo en su mínimo o por debajo (RN07). */
export interface StockBajo {
  idProducto: number;
  nombre: string;
  unidad: UnidadMedida;
  stock: number;
  stockMinimo: number;
  faltante: number;
}

/** Un lote con saldo y su distancia al vencimiento (RN16, RN17). */
export interface LoteAlerta {
  idProducto: number;
  producto: string;
  unidad: UnidadMedida;
  idLote: number;
  saldo: number;
  fechaVencimiento: string;
  /** Positiva mientras falta, cero si vence hoy, negativa si ya venció. */
  dias: number;
}

export interface Alertas {
  stockBajo: StockBajo[];
  porVencer: LoteAlerta[];
  vencidos: LoteAlerta[];
}
