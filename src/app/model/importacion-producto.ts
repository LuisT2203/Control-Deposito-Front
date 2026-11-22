/** Una fila de la vista previa del alta de productos por Excel (W2). */
export interface FilaProducto {
  numero: number;
  nombre: string;
  unidad?: string | null;
  stockMinimo?: number | null;
  controlaVencimiento: boolean;
  unaPorArea: boolean;
  activo: boolean;
  cantidad?: number | null;
  costoUnitario?: number | null;
  fechaVencimiento?: string | null;
  errores: string[];
}

export interface PrevisualizacionProductos {
  filas: FilaProducto[];
  totalFilas: number;
  filasValidas: number;
  filasConError: number;
  puedeConfirmar: boolean;
  mensaje?: string | null;
}

export interface ResultadoImportacionProductos {
  idIngreso: number;
  fecha: string;
  productos: number;
  unidades: number;
  costoTotal: number;
}
