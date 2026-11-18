export type UnidadMedida = 'UND' | 'KG' | 'LT' | 'GALON' | 'COSTAL';

export interface Producto {
  idProducto?: number;
  nombre: string;
  unidad: UnidadMedida;
  stockMinimo: number;
  controlaVencimiento: boolean;
  activo: boolean;
  actualizadoEn?: string;
  actualizadoPor?: string;
}
