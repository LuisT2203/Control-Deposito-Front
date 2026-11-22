import { Ingreso } from './ingreso';

/** Una fila de la vista previa del inventario inicial (ECUS-08). */
export interface FilaInventario {
  numero: number;
  producto: string;
  idProducto?: number | null;
  unidad?: string | null;
  cantidad?: number | null;
  costoUnitario?: number | null;
  fechaVencimiento?: string | null;
  errores: string[];
}

export interface PrevisualizacionInventario {
  filas: FilaInventario[];
  totalFilas: number;
  filasValidas: number;
  filasConError: number;
  hayInventarioInicial: boolean;
  puedeConfirmar: boolean;
  mensaje?: string | null;
}

export type ResultadoInventario = Ingreso;
