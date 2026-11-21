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

/** Corrección de un conteo: no edita el movimiento, agrega uno nuevo (RN31). */
export interface Ajuste {
  idProducto: number;
  idLote?: number | null;
  tipo: 'AJUSTE_MAS' | 'AJUSTE_MENOS';
  cantidad: number;
  observacion: string;
}

export interface AjusteResultado {
  idMovimiento: number;
  idProducto: number;
  producto: string;
  idLote?: number | null;
  cantidad: number;
  costoUnitario?: number | null;
  tipo: 'AJUSTE_MAS' | 'AJUSTE_MENOS';
  saldoDespues: number;
  fecha: string;
  usuario: string;
  observacion: string;
}
