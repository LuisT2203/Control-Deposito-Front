export type UnidadMedida = 'UND' | 'KG' | 'LT' | 'GALON' | 'COSTAL';

export interface LoteResumen {
  idLote: number;
  cantidad: number;
  fechaVencimiento?: string | null;
}

export interface Producto {
  idProducto?: number;
  nombre: string;
  unidad: UnidadMedida;
  stockMinimo: number;
  controlaVencimiento: boolean;
  /** A un área se entrega una unidad por vez de este producto (RN10). */
  unaPorArea: boolean;
  /** Al terminar el envase se descuenta una unidad (RN18). */
  descuentaAlTerminar: boolean;
  activo: boolean;
  /** Saldo calculado por el servidor; nunca se envía al guardar. */
  stock?: number;
  /** Lotes con saldo, del que vence primero al último. */
  lotes?: LoteResumen[];
  actualizadoEn?: string;
  actualizadoPor?: string;
}
