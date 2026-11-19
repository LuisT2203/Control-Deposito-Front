/**
 * Traduce el error de HTTP de negocio a un texto para la pantalla. El backend
 * devuelve `{ mensaje }`, una lista de validaciones o un texto plano.
 */
export function mensajeError(e: unknown, porDefecto: string): string {
  const err = e as { error?: { mensaje?: string } | string[] | string };
  if (Array.isArray(err?.error)) {
    return err.error.join(' ');
  }
  if (typeof err?.error === 'string') {
    return err.error;
  }
  return err?.error?.mensaje ?? porDefecto;
}
