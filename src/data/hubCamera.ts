/**
 * Cámara pura del Atrio: poses, intro, giro de 90° y viaje por el pasaje.
 * Sin React ni Three.js para poder verificar coordenadas exactas en las pruebas.
 */

import type { Artwork } from "./works";
import { BAY_PLAN, clampStation, layoutBays } from "./hubBays";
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
  far: 180,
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
  travel: 2.35,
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

/** Quintic easing: zero velocity and acceleration at the endpoints. */
export function smoothStep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Overlap the gaze, walking and approach phases instead of stopping at each waypoint. */
export function getStationMotion(t: number) {
  const x = clamp01(t);
  return {
    depart: smoothStep(x / 0.37),
    walk: smoothStep((x - 0.08) / 0.84),
    arrive: smoothStep((x - 0.63) / 0.37),
  };
}

export function stationTravelDuration(distance: number): number {
  return Math.min(4.1, Math.max(1.9, 1.45 + Math.abs(distance) / 6.5));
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
/** Entry viewpoint looks along the axis; the distant architectural tail is non-navigable. */
export function getAxialPose(heading: number, along: number, viewport: HubViewport): HubCameraPose {
  const width = Math.max(1, viewport.width), height = Math.max(1, viewport.height);
  const aspect = width / height;
  const compact = isCompactViewport(viewport);
  const fov = compact ? 68 : 55;
  return {position: corridorPoint(heading, along, 0, 1.65),
    target: corridorPoint(heading, along + 12, 0, 3.1), fov, filmOffset: 0};
}

/** An artwork gets an orthogonal, undistorted view on the opposite side of its bay. */
export function getCorridorPose(
  heading: number, works: readonly Artwork[], viewport: HubViewport,
  _fovOverride?: number, station = 0,
): HubCameraPose {
  const placements = layoutBays(works);
  const index = clampStation(station, placements.length);
  if (index === 0) return getAxialPose(heading, HUB_SPACE.corridor.start + 0.22, viewport);
  const bay = placements[index - 1];
  const width = Math.max(viewport.width, 1), height = Math.max(viewport.height, 1), aspect = width / height;
  const compact = isCompactViewport(viewport);
  const cameraLateral = -bay.side * 1.66;
  const d = BAY_PLAN.wallPlane + Math.abs(cameraLateral);
  const panel = Math.min(392, Math.max(300, width * 0.31));
  const freeWidth = compact ? 0.87 : Math.max(0.4, (width - panel - 60) / width);
  const freeHeight = compact ? (height < 450 ? 0.24 : 0.30) : 0.55;
  const centerX = compact ? 0.5 : (width - panel - 28) / (2 * width);
  const centerY = compact ? (height < 450 ? 0.19 : 0.26) : 0.40;
  const tanRequired = Math.max((bay.width + 2 * BAY_PLAN.frameBorder) / (2 * d * aspect * freeWidth),
    (bay.height + 2 * BAY_PLAN.frameBorder) / (2 * d * freeHeight));
  const fov = Math.min(110, Math.max(compact ? 60 : 42, 2 * Math.atan(tanRequired) * 180 / Math.PI + 2));
  const tan = Math.tan(fov * Math.PI / 360);
  // Translate the horizontal gaze vertically instead of tilting the image (no keystone).
  const y = bay.y - (0.5 - centerY) * 2 * d * tan;
  const filmOffset = (0.5 - centerX) * 2 * tan * aspect * 35 * Math.min(aspect, 1);
  return { position: corridorPoint(heading, bay.distance, cameraLateral, y),
    target: corridorPoint(heading, bay.distance, bay.side * BAY_PLAN.wallPlane, y), fov, filmOffset };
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
  const progress = direction === "enter" ? clamp01(t) : 1 - clamp01(t);
  if (progress === 0) return from;
  if (progress === 1) return to;
  const eased = smoothStep(progress);
  const lerp = (a: number, b: number) => a + (b - a) * eased;

  // La altura sigue una curva suave para no rozar el suelo ni el dintel.
  const position: Vec3 = [
    lerp(from.position[0], to.position[0]),
    lerp(from.position[1], to.position[1]),
    lerp(from.position[2], to.position[2]),
  ];
  // Rotate the gaze naturally while advancing; do not interpolate a moving look-at point.
  const endPitch = Math.atan2(to.target[1] - to.position[1], 12);
  const pitch = STANDING_PITCH + (endPitch - STANDING_PITCH) * smoothStep(progress);
  const target = targetFromGaze(position, yawForHeading(h), pitch, 12);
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

/** Screen position directly below the front edge of the selected frame. */
export function getStationLabelAnchor(works: readonly Artwork[], viewport: HubViewport, station: number) {
  const bay = layoutBays(works)[station - 1];
  if (!bay) return null;
  const pose = getCorridorPose(0, works, viewport, undefined, station);
  const width = Math.max(1, viewport.width), height = Math.max(1, viewport.height);
  const aspect = width / height;
  const distance = BAY_PLAN.wallPlane + 1.66 - 0.12;
  const tan = Math.tan(pose.fov * Math.PI / 360);
  const centerX = 0.5 - pose.filmOffset / (2 * tan * aspect * 35 * Math.min(aspect, 1));
  const bottomY = 0.5 - (bay.y - bay.height / 2 - BAY_PLAN.frameBorder - pose.position[1]) / (2 * distance * tan);
  return { x: centerX * width, y: bottomY * height };
}