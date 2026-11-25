import { LoteDisponible } from '../model/entrega';

/**
 * El lote que vence primero entre los que tienen fecha y no están vencidos.
 * Devuelve null si hay menos de dos: con uno solo la frase no aporta.
 * Las fechas llegan como AAAA-MM-DD, así que compararlas como texto alcanza.
 */
export function primerVencimiento(lotes: LoteDisponible[]): number | null {
  const conFecha = lotes.filter(lote => lote.fechaVencimiento && !lote.vencido);
  if (conFecha.length < 2) {
    return null;
  }
  const primero = conFecha.reduce((a, b) =>
    (b.fechaVencimiento as string) < (a.fechaVencimiento as string) ? b : a);
  return primero.idLote;
}

/** Fecha AAAA-MM-DD como DD/MM/AA, sin pasar por Date (no se corre por zona). */
export function fechaCorta(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio.slice(2)}`;
}

/**
 * Días transcurridos desde el vencimiento. Cero si todavía no venció o si la
 * fecha no se puede leer. La referencia se toma a medianoche local.
 */
export function diasVencido(fecha: string | null | undefined, hoy = new Date()): number {
  if (!fecha) {
    return 0;
  }
  const [anio, mes, dia] = fecha.split('-').map(Number);
  if (!anio || !mes || !dia) {
    return 0;
  }
  const vence = new Date(anio, mes - 1, dia);
  const referencia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const dias = Math.floor((referencia.getTime() - vence.getTime()) / 86_400_000);
  return Math.max(0, dias);
}

/**
 * Texto del lote para los selectores y las listas. Marca en mayúsculas los
 * vencidos con los días transcurridos: con dos lotes del mismo producto es la
 * única forma de no equivocarse al dar de baja.
 */
export function etiquetaLote(lote: LoteDisponible, unidad?: string): string {
  const saldo = unidad ? `${lote.saldo} ${unidad}` : `${lote.saldo}`;
  if (!lote.fechaVencimiento) {
    return `Lote ${lote.idLote} · sin vencimiento · ${saldo}`;
  }
  const base = `Lote ${lote.idLote} · vence ${fechaCorta(lote.fechaVencimiento)}`;
  const dias = diasVencido(lote.fechaVencimiento);
  if (lote.vencido || dias > 0) {
    const detalle = dias > 0 ? `VENCIDO hace ${dias} ${dias === 1 ? 'día' : 'días'}` : 'VENCIDO';
    return `${base} · ${detalle} · ${saldo}`;
  }
  return `${base} · ${saldo}`;
}
