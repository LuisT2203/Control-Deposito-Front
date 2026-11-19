export interface LoteDisponible {
  idLote: number;
  idProducto: number;
  producto: string;
  costoUnitario: number;
  fechaVencimiento?: string | null;
  saldo: number;
  vencido: boolean;
}

export interface LineaEntrega {
  idProducto: number;
  idLote?: number | null;
  idArea?: number | null;
  cantidad: number;
  observacion?: string | null;
}

export interface MovimientoEntrega {
  idMovimiento: number;
  idProducto: number;
  producto: string;
  idArea?: number | null;
  area?: string | null;
  cantidad: number;
  idLote: number;
  costoUnitario: number;
  fechaVencimiento?: string | null;
}

export interface Entrega {
  idEntrega?: number;
  fecha?: string;
  usuario?: string;
  receptor?: string;
  observacion?: string | null;
  lineas?: LineaEntrega[];
  movimientos?: MovimientoEntrega[];
  creadoEn?: string;
}
