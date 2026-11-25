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
