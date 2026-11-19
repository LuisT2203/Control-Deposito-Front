export type UnidadMedida = 'UND' | 'KG' | 'LT' | 'GALON' | 'COSTAL';

export interface Producto {
  idProducto?: number;
  nombre: string;
  unidad: UnidadMedida;
  stockMinimo: number;
  controlaVencimiento: boolean;
  activo: boolean;
  /** Saldo calculado por el servidor; nunca se envía al guardar. */
  stock?: number;
  actualizadoEn?: string;
  actualizadoPor?: string;
}
