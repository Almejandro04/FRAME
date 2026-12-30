/**
 * Cámara pura del Atrio: poses, intro, giro de 90° y viaje por el pasaje.
 * Sin React ni Three.js para poder verificar coordenadas exactas en las pruebas.
 */

import type { Artwork } from "./works";
import { layoutEndWall } from "./hubThemes";
import {
  HUB_SPACE,
  corridorPoint,
  headingDelta,
  headingInfo,
  normalizeHeading,
  yawForHeading,
  type Vec3,
} from "./hubSpace";

export interface HubCameraPose {
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
  readonly filmOffset: number;
}

export interface HubViewport {
  readonly width: number;
  readonly height: number;
}

export const ROOM_CAMERA = {
  fov: 74,
  eyeY: 1.65,
  lookDistance: 8.5,
  gazeY: 4.1,
  near: 0.08,
  far: 110,
} as const;

export const INTRO_CAMERA = {
  duration: 5.6,
  startPosition: [0, 0.72, 0.35] as Vec3,
  /** Inclinación inicial de la mirada hacia el techo (grados sobre la horizontal). */
  startPitchDeg: 88,
  /** Fracción inicial y final del tiempo usada para respirar antes/después. */
  holdStart: 0.06,
  holdEnd: 0.06,
} as const;

export const DURATIONS = {
  rotate: 0.62,
  travel: 2.5,
  intro: INTRO_CAMERA.duration,
} as const;

export const CORRIDOR_CAMERA = {
  /** Plano de los lienzos, ligeramente por delante de la pared del fondo. */
  artPlaneOffset: 0.08,
  minDistance: 5.2,
  maxDistance: 15.4,
  desktop: {
    eyeY: 2.55,
    panelMin: 300,
    panelMax: 392,
    panelRatio: 0.29,
    freeHeight: 0.74,
    centerScreenY: 0.5,
  },
  compact: {
    eyeY: 2.35,
    freeWidth: 0.9,
    freeHeight: 0.32,
    /** Centro vertical de la zona visible sobre la hoja inferior (0 = arriba). */
    centerScreenY: 0.28,
  },
} as const;

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/* -------------------------------------------------------------------------- */
/* Patio: de pie mirando a cada puerta                                         */
/* -------------------------------------------------------------------------- */

/** Widen portrait framing enough to retain both door jambs rather than showing only the tunnel. */
export function getRoomFov(viewport: HubViewport): number {
  const aspect = Math.max(0.25, viewport.width / Math.max(viewport.height, 1));
  const fit = Math.atan(2.9 / (HUB_SPACE.half * aspect)) * 360 / Math.PI;
  return Math.min(105, Math.max(ROOM_CAMERA.fov, fit + 3));
}

export function roomTarget(heading: number): Vec3 {
  return corridorPoint(heading, ROOM_CAMERA.lookDistance, 0, ROOM_CAMERA.gazeY);
}

/** Pose de pie en el centro del patio mirando a la puerta de `heading`. */
export function getRoomPose(heading: number, fov: number = ROOM_CAMERA.fov): HubCameraPose {
  return {
    position: [0, ROOM_CAMERA.eyeY, 0],
    target: roomTarget(normalizeHeading(heading)),
    fov,
    filmOffset: 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Introducción: tumbado mirando al lucernario → de pie mirando a Mi galería  */
/* -------------------------------------------------------------------------- */

/** Dirección de mirada con guiñada y elevación dadas (0 = norte, 0 = horizonte). */
export function gazeDirection(yaw: number, pitchUp: number): Vec3 {
  const horizontal = Math.cos(pitchUp);
  return [-Math.sin(yaw) * horizontal, Math.sin(pitchUp), -Math.cos(yaw) * horizontal];
}

export function targetFromGaze(position: Vec3, yaw: number, pitchUp: number, distance = 10): Vec3 {
  const dir = gazeDirection(yaw, pitchUp);
  return [position[0] + dir[0] * distance, position[1] + dir[1] * distance, position[2] + dir[2] * distance];
}

/** Elevación de la mirada de pie (radianes) hacia el punto de fuga de la puerta. */
export const STANDING_PITCH = Math.atan2(
  ROOM_CAMERA.gazeY - ROOM_CAMERA.eyeY,
  ROOM_CAMERA.lookDistance,
);

/**
 * Pose de la introducción para t ∈ [0, 1]. t = 0: tumbado en el suelo mirando
 * casi en vertical al lucernario; t = 1: de pie en el centro mirando a Mi
 * galería (idéntica a getRoomPose(0)).
 */
export function getIntroPose(t: number, fov: number = ROOM_CAMERA.fov): HubCameraPose {
  const clamped = clamp01(t);
  const span = 1 - INTRO_CAMERA.holdStart - INTRO_CAMERA.holdEnd;
  const eased = easeInOutCubic(clamp01((clamped - INTRO_CAMERA.holdStart) / span));
  const startPitch = (INTRO_CAMERA.startPitchDeg * Math.PI) / 180;
  const y = INTRO_CAMERA.startPosition[1] + (ROOM_CAMERA.eyeY - INTRO_CAMERA.startPosition[1]) * eased;
  const z = INTRO_CAMERA.startPosition[2] + (0 - INTRO_CAMERA.startPosition[2]) * eased;
  const x = INTRO_CAMERA.startPosition[0] * (1 - eased);
  const pitch = startPitch + (STANDING_PITCH - startPitch) * eased;
  const position: Vec3 = [x, y, z];
  if (eased >= 1) {
    return getRoomPose(0, fov);
  }
  return {
    position,
    target: targetFromGaze(position, 0, pitch, 10),
    fov,
    filmOffset: 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Giro preciso de 90° alrededor del centro del patio                          */
/* -------------------------------------------------------------------------- */

/**
 * Pose durante un giro de `from` a `to` (t ∈ [0, 1]). La cámara permanece en
 * el centro y solo gira sobre Y; con una diferencia de ±1 recorre exactamente
 * 90° por el lado solicitado.
 */
export function getRotationPose(
  from: number,
  to: number,
  t: number,
  fov: number = ROOM_CAMERA.fov,
): HubCameraPose {
  const delta = headingDelta(from, to);
  const eased = easeInOutCubic(t);
  const yaw = yawForHeading(from) - delta * (Math.PI / 2) * eased;
  const position: Vec3 = [0, ROOM_CAMERA.eyeY, 0];
  return {
    position,
    target: targetFromGaze(position, yaw, STANDING_PITCH, 10),
    fov,
    filmOffset: 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Pasaje: encuadre de la pared del fondo                                      */
/* -------------------------------------------------------------------------- */

export function getCorridorFov(aspect: number): number {
  if (aspect >= 1.5) return 48;
  if (aspect >= 1.15) return 54;
  return 62;
}

export function isCompactViewport(viewport: HubViewport): boolean {
  const aspect = viewport.width / Math.max(viewport.height, 1);
  return viewport.width <= 900 || aspect < 1.15;
}

/**
 * Pose dentro del pasaje para mirar la pared del fondo. En escritorio la
 * pintura se desplaza ópticamente a la izquierda para dejar libre el panel
 * lateral; en móvil queda arriba, sobre la hoja inferior.
 */
export function getCorridorPose(
  heading: number,
  works: readonly Artwork[],
  viewport: HubViewport,
  fovOverride?: number,
): HubCameraPose {
  const width = Math.max(viewport.width, 1);
  const height = Math.max(viewport.height, 1);
  const aspect = width / height;
  const compact = isCompactViewport(viewport);
  const fov = fovOverride ?? getCorridorFov(aspect);
  const tan = Math.tan((fov * Math.PI) / 360);
  const layout = layoutEndWall(works);
  const artCenterY = (layout.minY + layout.maxY) / 2;

  let freeWidth: number;
  let freeHeight: number;
  let centerX: number;
  let centerY: number;
  let eyeY: number;

  if (compact) {
    freeWidth = CORRIDOR_CAMERA.compact.freeWidth;
    freeHeight = CORRIDOR_CAMERA.compact.freeHeight;
    centerX = 0.5;
    centerY = CORRIDOR_CAMERA.compact.centerScreenY;
    eyeY = CORRIDOR_CAMERA.compact.eyeY;
  } else {
    const panel = Math.min(
      CORRIDOR_CAMERA.desktop.panelMax,
      Math.max(CORRIDOR_CAMERA.desktop.panelMin, width * CORRIDOR_CAMERA.desktop.panelRatio),
    );
    const gutter = Math.min(44, width * 0.035);
    freeWidth = Math.max(0.46, (width - panel - gutter * 2) / width);
    freeHeight = CORRIDOR_CAMERA.desktop.freeHeight;
    centerX = (width - panel - gutter) / 2 / width;
    centerY = CORRIDOR_CAMERA.desktop.centerScreenY;
    eyeY = CORRIDOR_CAMERA.desktop.eyeY;
  }

  const distanceForWidth = layout.width / (2 * tan * aspect * freeWidth);
  const distanceForHeight = layout.height / (2 * tan * freeHeight);
  const distance = Math.max(
    CORRIDOR_CAMERA.minDistance,
    Math.min(CORRIDOR_CAMERA.maxDistance, Math.max(distanceForWidth, distanceForHeight)),
  );

  const artPlane = HUB_SPACE.corridor.end - CORRIDOR_CAMERA.artPlaneOffset;
  const cameraAlong = artPlane - distance;
  const position = corridorPoint(heading, cameraAlong, 0, eyeY);
  // Desplazamiento vertical de la mirada para subir/bajar la obra en pantalla.
  const targetY = artCenterY - (0.5 - centerY) * 2 * distance * tan;
  const target = corridorPoint(heading, HUB_SPACE.corridor.end, 0, targetY);
  // Desplazamiento óptico horizontal (filmOffset de Three.js) sin keystone.
  const filmOffset = (0.5 - centerX) * 2 * tan * aspect * 35 * Math.min(aspect, 1);

  return { position, target, fov, filmOffset };
}

/* -------------------------------------------------------------------------- */
/* Viaje patio ↔ pasaje                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Pose del viaje en línea recta por el eje de la puerta. t = 0 es la pose de
 * pie en el patio mirando a esa puerta; t = 1 es la pose interior del pasaje.
 */
export function getTravelPose(
  heading: number,
  works: readonly Artwork[],
  viewport: HubViewport,
  t: number,
  direction: "enter" | "return" = "enter",
): HubCameraPose {
  const h = normalizeHeading(heading);
  const from = getRoomPose(h, getRoomFov(viewport));
  const to = getCorridorPose(h, works, viewport);
  const eased = easeInOutCubic(direction === "enter" ? t : 1 - clamp01(t));
  const lerp = (a: number, b: number) => a + (b - a) * eased;

  // La altura sigue una curva suave para no rozar el suelo ni el dintel.
  const position: Vec3 = [
    lerp(from.position[0], to.position[0]),
    lerp(from.position[1], to.position[1]),
    lerp(from.position[2], to.position[2]),
  ];
  const target: Vec3 = [
    lerp(from.target[0], to.target[0]),
    lerp(from.target[1], to.target[1]),
    lerp(from.target[2], to.target[2]),
  ];
  return {
    position,
    target,
    fov: lerp(from.fov, to.fov),
    filmOffset: lerp(from.filmOffset, to.filmOffset),
  };
}

/** Distancia al centro del patio de la cámara en el pasaje (para pruebas y depuración). */
export function corridorCameraDistance(works: readonly Artwork[], viewport: HubViewport): number {
  const pose = getCorridorPose(0, works, viewport);
  return Math.abs(pose.position[2]);
}

/** Etiqueta accesible de la dirección de mirada. */
export function facingLabel(heading: number): string {
  return headingInfo(heading).cardinal;
}
