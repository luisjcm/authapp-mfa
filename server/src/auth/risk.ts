/**
 * Puntuación de riesgo según el User-Agent. Es solo informativa (se registra en el log):
 * el cliente puede falsificar esa cabecera, así que nunca sirve para saltarse el MFA.
 */
export function evaluateRisk(userAgent: string): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  if (userAgent.includes('curl') || userAgent.includes('PostmanRuntime')) {
    score += 40;
    reasons.push('Petición emitida desde una herramienta automatizada.');
  }
  if (!['Mozilla', 'Expo', 'okhttp', 'CFNetwork'].some((known) => userAgent.includes(known))) {
    score += 30;
    reasons.push('Dispositivo o navegador no reconocido.');
  }

  return { score, reasons };
}
