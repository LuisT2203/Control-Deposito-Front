export interface Baja {
  idProducto: number;
  idLote?: number | null;
  cantidad: number;
  motivo: string;
  observacion?: string | null;
}

export interface BajaResultado {
  idMovimiento: number;
  idProducto: number;
  producto: string;
  idLote: number;
  cantidad: number;
  costoUnitario: number;
  motivo: string;
  fecha: string;
  usuario: string;
  observacion?: string | null;
}

export interface Devolucion {
  idMovimientoOrigen: number;
  cantidad: number;
  observacion: string;
  descartar: boolean;
}

export interface DevolucionResultado {
  idMovimiento: number;
  idMovimientoOrigen: number;
  idProducto: number;
  producto: string;
  idArea?: number | null;
  area?: string | null;
  cantidad: number;
  idLote: number;
  costoUnitario: number;
  fecha: string;
  usuario: string;
  observacion: string;
  idMovimientoBaja?: number | null;
}
