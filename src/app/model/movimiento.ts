export type TipoMovimiento =
  | 'INGRESO'
  | 'ENTREGA'
  | 'DEVOLUCION'
  | 'BAJA'
  | 'AJUSTE_MAS'
  | 'AJUSTE_MENOS';

export type MotivoBaja = 'VENCIMIENTO' | 'DANO' | 'PRODUCTO_TERMINADO' | 'OTRO';

export interface Movimiento {
  idMovimiento: number;
  fecha: string;
  tipo: TipoMovimiento;
  motivo?: MotivoBaja | null;
  cantidad: number;
  /** Cantidad con el signo ya aplicado: negativa en las salidas. */
  efecto: number;
  saldoAntes?: number | null;
  saldoDespues?: number | null;
  costoUnitario?: number | null;
  idLote?: number | null;
  fechaVencimiento?: string | null;
  idProducto?: number | null;
  producto?: string | null;
  unidad?: string | null;
  idArea?: number | null;
  area?: string | null;
  /** Documento que originó el movimiento: la entrega o el ingreso. */
  idEntrega?: number | null;
  idIngreso?: number | null;
  usuario?: string | null;
  observacion?: string | null;
}
