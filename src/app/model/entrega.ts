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
  /** Lo que ya volvió de esta línea; viene en el detalle (D18). */
  cantidadDevuelta?: number | null;
  /** Lo que todavía se puede devolver (RN25). */
  cantidadDisponible?: number | null;
}

export interface Entrega {
  idEntrega?: number;
  /** `AREA` abre período; `PERSONAL` no lleva destino y no toca períodos (D45). */
  tipo?: 'AREA' | 'PERSONAL';
  fecha?: string;
  usuario?: string;
  /** Quien recibe: clave del catálogo de personal (D43). */
  idPersona?: number;
  /** Nombre de quien recibe, solo de lectura. */
  receptor?: string;
  observacion?: string | null;
  lineas?: LineaEntrega[];
  movimientos?: MovimientoEntrega[];
  creadoEn?: string;
  /** La persona confirmó repetir una entrega de la misma área y producto en menos de 24 h. */
  confirmarRepeticion?: boolean;
}

/** Una fila del historial: la cabecera con cuántas líneas y destinos tiene. */
export interface EntregaResumen {
  idEntrega: number;
  tipo: 'AREA' | 'PERSONAL';
  fecha: string;
  idPersona: number;
  receptor: string;
  usuario: string;
  observacion?: string | null;
  cantidadLineas: number;
  cantidadDestinos: number;
  total: number;
}

/** Cuánto se entregó de un producto con el filtro elegido. */
export interface TotalEntrega {
  idProducto: number;
  producto: string;
  unidad: string;
  cantidad: number;
  costo: number;
}

export interface FiltroEntregas {
  tipo?: 'AREA' | 'PERSONAL' | null;
  desde?: string | null;
  hasta?: string | null;
  idPersona?: number | null;
  idArea?: number | null;
  idProducto?: number | null;
}
