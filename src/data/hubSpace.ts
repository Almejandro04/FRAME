/**
 * Geometría del Atrio FRAME: un patio cuadrado con cuatro pasajes altos,
 * uno por cada punto cardinal. Sin React ni Three.js: solo números y
 * utilidades puras que comparten la escena 3D, la vista estática y las pruebas.
 *
 * Convención: el eje +X mira al Este, +Z al Sur y -Z al Norte. La cámara
 * arranca en el centro (0, eye, 0) mirando al Norte (Mi galería).
 */

export type Vec3 = readonly [number, number, number];

export const HUB_SPACE = {
  /** Semiancho interior del patio (x, z = ±half). */
  half: 5.5,
  wallThickness: 0.55,
  height: 9.2,
  /** Hueco del lucernario central en el techo. */
  skylightHalf: 3.1,
  /** Columna: radio, base y altura del capitel. */
  column: {
    radius: 0.34,
    baseHeight: 0.34,
    capitalBottom: 7.3,
    capitalTop: 8.15,
    cornerInset: 0.52,
    portalOffset: 0.62,
    portalInset: 0.42,
  },
  /** Entablamento perimetral que reciben las columnas. */
  entablature: { bottom: 7.84, top: 8.62 },
  portal: {
    halfWidth: 2.2,
    springY: 5.4,
    /** Punto más alto del arco de medio punto: springY + halfWidth. */
    apexY: 7.6,
    archSegments: 28,
    keystoneSize: [0.46, 0.62, 0.16] as Vec3,
  },
  corridor: {
    /** Distancia desde el centro del patio donde empieza el pasaje (cara exterior del muro). */
    start: 6.05,
    length: 143.2,
    /** Distancia desde el centro donde termina la pared del fondo. */
    end: 149.25,
    halfWidth: 2.2,
    height: 7.6,
    /** Ritmo de nervaduras / marcos a lo largo del pasaje. */
    ribOffsets: [3.1, 7.5, 11.9, 16.3, 20.7] as readonly number[],
    /** Línea de luz continua en el techo. */
    ceilingStrip: { width: 0.95, from: 0.9, to: 142.4 },
    /** Ancho del zócalo/lambrín y del filete superior. */
    dadoHeight: 1.25,
    runnerHalfWidth: 0.86,
  },
  /** Límites de la planta completa para sombras y niebla. */
  bounds: {
    min: -149.5,
    max: 149.5,
  },
} as const;

/** Las cuatro direcciones, en el orden exacto de las puertas (0..3). */
export type Heading = 0 | 1 | 2 | 3;
export type DoorSlot = 0 | 1 | 2 | 3;

export interface HeadingInfo {
  readonly heading: Heading;
  /** Punto cardinal en español. */
  readonly cardinal: "Norte" | "Este" | "Sur" | "Oeste";
  readonly short: "N" | "E" | "S" | "O";
  /** Vector unitario de avance desde el centro del patio. */
  readonly direction: Vec3;
  /** Vector unitario hacia la derecha de la cámara cuando mira en esa dirección. */
  readonly right: Vec3;
}

export const HEADINGS: readonly HeadingInfo[] = [
  { heading: 0, cardinal: "Norte", short: "N", direction: [0, 0, -1], right: [1, 0, 0] },
  { heading: 1, cardinal: "Este", short: "E", direction: [1, 0, 0], right: [0, 0, 1] },
  { heading: 2, cardinal: "Sur", short: "S", direction: [0, 0, 1], right: [-1, 0, 0] },
  { heading: 3, cardinal: "Oeste", short: "O", direction: [-1, 0, 0], right: [0, 0, -1] },
] as const;

export interface HubSlotInfo {
  readonly slot: DoorSlot;
  readonly heading: Heading;
  /** Tipo lógico de puerta. */
  readonly kind: "demo" | "discovery" | "search";
  /** Etiqueta fija de la puerta (los temas de descubrimiento y búsqueda cambian). */
  readonly doorLabel: string;
  readonly cardinal: string;
}

export const HUB_SLOTS: readonly HubSlotInfo[] = [
  { slot: 0, heading: 0, kind: "demo", doorLabel: "Mi galería", cardinal: "Norte" },
  { slot: 1, heading: 1, kind: "discovery", doorLabel: "Descubrimiento I", cardinal: "Este" },
  { slot: 2, heading: 2, kind: "discovery", doorLabel: "Descubrimiento II", cardinal: "Sur" },
  { slot: 3, heading: 3, kind: "search", doorLabel: "Buscar", cardinal: "Oeste" },
] as const;

export function normalizeHeading(value: number): Heading {
  return ((((Math.trunc(value) % 4) + 4) % 4) as Heading);
}

/** Grados de giro (con signo) para pasar de una dirección a otra por el camino más corto. */
export function headingDelta(from: number, to: number): number {
  let delta = (normalizeHeading(to) - normalizeHeading(from) + 4) % 4;
  if (delta === 3) delta = -1;
  return delta;
}

/** Guiñada (radianes alrededor de Y) para mirar en una dirección. 0 = Norte (-Z). */
export function yawForHeading(heading: number): number {
  return (-normalizeHeading(heading) * Math.PI) / 2;
}

export function headingInfo(heading: number): HeadingInfo {
  return HEADINGS[normalizeHeading(heading)];
}

export function headingDirection(heading: number): Vec3 {
  return headingInfo(heading).direction;
}

export function headingRight(heading: number): Vec3 {
  return headingInfo(heading).right;
}

/**
 * Convierte coordenadas locales del pasaje (avance, lateral, altura) a mundo.
 * `distance` se mide desde el centro del patio; `lateral` crece a la derecha.
 */
export function corridorPoint(heading: number, distance: number, lateral = 0, y = 0): Vec3 {
  const info = headingInfo(heading);
  return [
    info.direction[0] * distance + info.right[0] * lateral,
    y,
    info.direction[2] * distance + info.right[2] * lateral,
  ];
}

/** ¿El punto (x, z) cae dentro del volumen útil del pasaje de esa dirección? */
export function isInsideCorridor(heading: number, x: number, z: number, margin = 0): boolean {
  const info = headingInfo(heading);
  const along = x * info.direction[0] + z * info.direction[2];
  const lateral = x * info.right[0] + z * info.right[2];
  return (
    along >= HUB_SPACE.corridor.start - margin &&
    along <= HUB_SPACE.corridor.end + margin &&
    Math.abs(lateral) <= HUB_SPACE.corridor.halfWidth + margin
  );
}

/** ¿El punto está dentro del patio cuadrado? */
export function isInsideRoom(x: number, z: number, margin = 0): boolean {
  return Math.abs(x) <= HUB_SPACE.half + margin && Math.abs(z) <= HUB_SPACE.half + margin;
}
