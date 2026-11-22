export interface LineaIngreso {
  idProducto: number | null;
  cantidad: number | null;
  costoUnitario: number | null;
  fechaVencimiento: string | null;
  observacion?: string | null;
}

export interface LoteCreado {
  idLote: number;
  idProducto: number;
  producto: string;
  cantidad: number;
  costoUnitario: number;
  fechaVencimiento?: string | null;
}

export interface Ingreso {
  idIngreso?: number;
  fecha?: string;
  usuario?: string;
  observacion?: string | null;
  /** Verdadero solo en el ingreso de apertura (RF11). */
  esInicial?: boolean;
  lineas?: LineaIngreso[];
  lotes?: LoteCreado[];
  creadoEn?: string;
}
