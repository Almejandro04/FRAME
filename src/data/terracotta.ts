/**
 * Datos de la sala Terracota: paleta, medidas, ritmo de arcos, estaciones de
 * cámara y ajustes de luz. Los componentes de la escena solo interpretan estos
 * valores; aquí no hay código de React ni de Three.js.
 */

import { WORKS } from './works';

export type Vec3 = [number, number, number];

export interface CameraPose {
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
  readonly filmOffset: number;
}

export const TERRACOTTA_PALETTE = {
  /** Niebla y fondo: rosa arcilla muy claro, sin oscuridad. */
  haze: "#d9beb1",
  wall: "#b98b7f",
  rib: "#c79c90",
  trim: "#ecdccf",
  floor: "#e8ddd1",
  ceiling: "#dcc5b9",
  baseboard: "#eedfd2",
  endWall: "#c29488",
  niche: "#f9ecdd",
  nicheGlow: "#fff4e6",
  frameWalnut: "#5a4131",
  frameGold: "#c9a26b",
  frameBack: "#33241c",
  plinth: "#d9c6b7",
  lightStrip: "#fff0db",
  glowWarm: "#ffe0bd",
  lightWarm: "#ffd7b0",
  lightNeutral: "#fff1e2",
  hemisphereGround: "#c39a8c",
} as const;

export const TERRACOTTA_SPACE = {
  /** Semiancho interior de la nave (x = ±halfWidth). */
  halfWidth: 4.4,
  wallThickness: 0.36,
  ceilingHeight: 6.3,
  shellThickness: 0.28,
  /** Extremo del vestíbulo detrás de la cámara y muro de fondo. */
  nearZ: 15.2,
  farZ: -40.0,

  rib: {
    /** Seis arcos de medio punto, ritmo constante de 8 m. */
    z: [6.2, -1.8, -9.8, -17.8, -25.8, -33.8],
    radius: 3.04,
    trimInnerRadius: 3.025,
    trimOuterRadius: 3.26,
    springY: 2.86,
    halfWidth: 4.56,
    thickness: 0.56,
    trimThickness: 0.68,
    baseY: -0.06,
    topY: 6.36,
    curveSegments: 40,
  },

  bays: {
    /** Centros de las seis crujías entre arcos (la última llega al muro de fondo). */
    centerZ: [2.2, -5.8, -13.8, -21.8, -29.8, -36.9],
    lightStripWidth: 2.35,
    lightStripLength: 0.95,
    lightStripY: 6.262,
    ceilingGlowY: 6.292,
    floorPoolSize: [8.8, 6.2] as const,
    floorPoolY: 0.006,
  },

  artwork: {
    wallX: -4.4,
    centerY: 2.42,
    maxWidth: 2.2,
    maxHeight: 1.74,
    frameBorder: 0.085,
    frameLip: 0.022,
    frameDepth: 0.13,
    frameLift: 0.01,
    paintingZ: 0.108,
    backingZ: 0.086,
    glowOffsetX: 0.014,
    glowSize: [3.9, 4.2] as const,
    glowCenterY: 2.5,
  },

  endNiche: {
    radius: 2.15,
    trimOuterRadius: 2.42,
    springY: 2.95,
    baseY: 0.02,
    trimDepth: 0.24,
    curveSegments: 40,
  },

  lighting: {
    exposure: 1.04,
    fogDensity: 0.0135,
    hemisphereIntensity: 2.25,
    ambientIntensity: 0.32,
    bayLightY: 5.05,
    bayLightIntensity: 24,
    bayLightDistance: 13,
    bayLightDecay: 2,
    artAccentOffset: [-2.95, 4.55, 0.18] as Vec3,
    artAccentIntensity: 9,
    artAccentDistance: 7,
    artAccentDecay: 2,
    sun: {
      position: [5.5, 13.5, 3.5] as Vec3,
      target: [0, 0, -13] as Vec3,
      intensity: 1.25,
      shadowMapSize: 2048,
      shadowBounds: { left: -11, right: 11, top: 13, bottom: -13, near: 1, far: 60 },
      shadowBias: -0.0004,
      shadowNormalBias: 0.035,
    },
  },
} as const;

/** Z de cada una de las cuatro obras (primeras cuatro crujías). */
export const ARTWORK_Z: readonly number[] = TERRACOTTA_SPACE.bays.centerZ.slice(0, 4);

export const TERRACOTTA_CAMERA = {
  overview: {
    position: [-0.6, 2.5, 9.4] as Vec3,
    target: [-5.2, 2.72, -8.0] as Vec3,
  },
  /** Estación amplia (aspecto ≥ 1,25): obra a la izquierda y ficha a la derecha. */
  station: {
    x: 1.05,
    y: 2.42,
    behind: 1.15,
    targetX: -3.9,
    targetY: 2.4,
    targetBehind: 1.6,
  },
  /** Ventanas intermedias (0,9 ≤ aspecto < 1,25): misma composición, un paso más atrás. */
  mediumStation: {
    x: 1.4,
    y: 2.42,
    behind: 1.3,
    targetX: -3.75,
    targetY: 2.1,
    targetBehind: 1.7,
  },
  /**
   * Retrato (aspecto < 0,9): la obra queda centrada en la mitad superior,
   * por encima de la ficha en hoja inferior. La cámara mira de frente al
   * muro para que el cuadro no se salga del encuadre estrecho.
   */
  portraitStation: {
    x: 1.0,
    y: 2.3,
    behind: 1.9,
    targetX: -4.25,
    targetY: 1.15,
    targetBehind: 0,
  },
  /** Suavizado del viaje entre estaciones (1/s). */
  damping: 4.2,
} as const;

export function getFov(aspect: number): number {
  if (aspect >= 1.5) return 50;
  if (aspect >= 1.25) return 56;
  return 64;
}

/** Pose de cámara para una estación: 0 = vestíbulo, 1..4 = obras. */
export function getStationPose(station: number, aspect: number, viewportWidth = 1280): CameraPose {
  const fov = getFov(aspect);
  const clamped = Math.max(0, Math.min(station, ARTWORK_Z.length));

  if (clamped === 0) {
    return {
      position: [...TERRACOTTA_CAMERA.overview.position],
      target: [...TERRACOTTA_CAMERA.overview.target],
      fov,
      filmOffset: 0,
    };
  }

  const z = ARTWORK_Z[clamped - 1];
  const work = WORKS[clamped - 1];
  const art = TERRACOTTA_SPACE.artwork;
  const painting = getPaintingSize(work.imageWidth, work.imageHeight);
  const compact = viewportWidth <= 900 || aspect < 1.25;
  const tan = Math.tan(fov * Math.PI / 360);
  const free = compact ? 0.90 : Math.max(0.56, 1 - (Math.min(392, viewportWidth * 0.30) + Math.max(20, Math.min(80, viewportWidth * 0.052))) / viewportWidth);
  const distance = Math.min(6.45, Math.max(
    2.95,
    (painting.width + 0.23) / (2 * tan * aspect * free * 0.80),
    (painting.height + 0.23) / (2 * tan * (compact ? 0.36 : 0.67))
  ));
  const plane = art.wallX + art.frameLift + art.paintingZ;
  const y = compact ? Math.max(0.75, art.centerY - 0.44 * distance * tan) : art.centerY;
  return {
    position: [plane + distance, y, z],
    target: [plane, y, z],
    fov,
    filmOffset: compact ? 0 : (1 - free) * 35 * Math.min(aspect, 1) * tan * aspect,
  };
}
export interface PaintingSize {
  readonly width: number;
  readonly height: number;
  readonly aspect: number;
}

/** Tamaño del lienzo en la sala: encaja en la caja máxima sin deformar la proporción. */
export function getPaintingSize(imageWidth: number, imageHeight: number): PaintingSize {
  const aspect = imageWidth / imageHeight;
  let width: number = TERRACOTTA_SPACE.artwork.maxWidth;
  let height = width / aspect;
  if (height > TERRACOTTA_SPACE.artwork.maxHeight) {
    height = TERRACOTTA_SPACE.artwork.maxHeight;
    width = height * aspect;
  }
  return { width, height, aspect };
}
