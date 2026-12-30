/** Utilidades pequeñas de formato y navegación. */

export function pad2(value: number): string {
  return String(Math.max(0, Math.trunc(value))).padStart(2, "0");
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

/** Lee `?obra=N` y lo limita al rango válido (1..total); null si no es válido. */
export function parseStationParam(raw: string | null, total: number): number | null {
  if (!raw) return null;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 1 || value > total) return null;
  return value;
}
