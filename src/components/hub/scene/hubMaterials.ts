"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HubPalette, HubTheme, DreamcoreAtmosphere } from "@/data/hubThemes";
import { ceramicTexture } from "./DreamcoreLayers";
import {
  createGlowTexture,
  createPlasterTexture,
  createStoneTexture,
} from "@/components/exhibition/scene/textures";

/* -------------------------------------------------------------------------- */
/* Texturas propias del Atrio                                                  */
/* -------------------------------------------------------------------------- */

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo crear el contexto 2D de una textura del atrio.");
  return [canvas, context];
}

/** Vidrio del lucernario: azul turquesa profundo con nubes y destellos suaves. */
export function createSkylightTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, context] = makeCanvas(size);
  const base = context.createRadialGradient(size * 0.5, size * 0.46, size * 0.04, size * 0.5, size * 0.5, size * 0.72);
  base.addColorStop(0, "#d6f7f4");
  base.addColorStop(0.28, "#8fdfe6");
  base.addColorStop(0.58, "#3d9dc0");
  base.addColorStop(0.86, "#1d5f8a");
  base.addColorStop(1, "#123f66");
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);

  // Nubes difusas deterministas.
  const clouds = [
    [0.3, 0.34, 0.24, "rgba(255,255,255,0.34)"],
    [0.62, 0.42, 0.3, "rgba(225,250,250,0.28)"],
    [0.46, 0.64, 0.34, "rgba(190,240,244,0.22)"],
    [0.76, 0.24, 0.2, "rgba(255,255,255,0.22)"],
    [0.22, 0.7, 0.26, "rgba(30,90,130,0.2)"],
  ] as const;
  for (const [cx, cy, radius, color] of clouds) {
    const cloud = context.createRadialGradient(cx * size, cy * size, 0, cx * size, cy * size, radius * size);
    cloud.addColorStop(0, color);
    cloud.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = cloud;
    context.fillRect(0, 0, size, size);
  }

  // Reflejos alargados como de agua tranquila.
  context.globalAlpha = 0.22;
  context.strokeStyle = "#eafcff";
  for (let i = 0; i < 14; i += 1) {
    const y = (i + 0.5) * (size / 14);
    const sway = Math.sin(i * 1.7) * 26;
    const wave = context.createLinearGradient(0, y, size, y);
    wave.addColorStop(0, "rgba(255,255,255,0)");
    wave.addColorStop(0.5, "rgba(240,252,255,0.85)");
    wave.addColorStop(1, "rgba(255,255,255,0)");
    context.strokeStyle = wave;
    context.lineWidth = 1.5 + (i % 3);
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(size * 0.3, y + sway, size * 0.66, y - sway, size, y);
    context.stroke();
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Vista del fondo del pasaje: degradado del horizonte con un sol/luna difuso. */
export function createHorizonTexture(horizon: readonly [string, string, string]): THREE.CanvasTexture {
  const size = 256;
  const [canvas, context] = makeCanvas(size);
  const sky = context.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, horizon[0]);
  sky.addColorStop(0.55, horizon[1]);
  sky.addColorStop(1, horizon[2]);
  context.fillStyle = sky;
  context.fillRect(0, 0, size, size);

  // Halo luminoso.
  const halo = context.createRadialGradient(size * 0.5, size * 0.46, 2, size * 0.5, size * 0.46, size * 0.4);
  halo.addColorStop(0, "rgba(255,250,236,0.95)");
  halo.addColorStop(0.35, "rgba(255,244,222,0.45)");
  halo.addColorStop(1, "rgba(255,240,214,0)");
  context.fillStyle = halo;
  context.fillRect(0, 0, size, size);

  // Bandas horizontales muy suaves (bruma o agua lejana).
  context.globalAlpha = 0.2;
  context.fillStyle = "#ffffff";
  for (let i = 0; i < 5; i += 1) {
    const y = size * (0.6 + i * 0.075);
    const height = Math.max(1, 4 - i * 0.6);
    context.fillRect(0, y, size, height);
  }
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/* -------------------------------------------------------------------------- */
/* Materiales del patio                                                        */
/* -------------------------------------------------------------------------- */

export interface HubRoomMaterials {
  ivory: THREE.MeshStandardMaterial;
  ivoryTrim: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  lapis: THREE.MeshStandardMaterial;
  lapisDark: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  bronzePatina: THREE.MeshStandardMaterial;
  skylight: THREE.MeshBasicMaterial;
  skylightFrame: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshBasicMaterial;
  lanternGlass: THREE.MeshStandardMaterial;
  plantLeaf: THREE.MeshStandardMaterial;
  plantStem: THREE.MeshStandardMaterial;
  pot: THREE.MeshStandardMaterial;
  cushion: THREE.MeshStandardMaterial;
  lightPool: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createHubRoomMaterials(): HubRoomMaterials {
  const ivoryMap = createPlasterTexture({ base: "#f0e6d4", seed: 101, repeat: [3, 2], variation: 4, blotch: 8 });
  const trimMap = createStoneTexture({ base: "#f5eddd", seed: 131, repeat: [0.5, 0.5], variation: 3, veinCount: 8 });
  const ceilingMap = createPlasterTexture({ base: "#eee2cf", seed: 151, repeat: [3, 3], variation: 4, blotch: 9 });
  const floorMap = createStoneTexture({ base: "#eadfcc", seed: 173, repeat: [5, 5], variation: 4, tiles: 4, veinCount: 26, size: 512 });
  const lapisMap = createStoneTexture({ base: "#2a4d7c", seed: 197, repeat: [2.2, 1], variation: 7, veinCount: 16, size: 512 });
  const lapisDarkMap = createStoneTexture({ base: "#1c3559", seed: 211, repeat: [2, 2], variation: 5, veinCount: 10, size: 256 });
  const skylightMap = createSkylightTexture();
  const glowMap = createGlowTexture("255, 233, 196", [
    [0, 0.85],
    [0.45, 0.34],
    [1, 0],
  ]);

  const materials: HubRoomMaterials = {
    ivory: new THREE.MeshStandardMaterial({ map: ivoryMap, roughness: 0.92, metalness: 0 }),
    ivoryTrim: new THREE.MeshStandardMaterial({ map: trimMap, roughness: 0.72, metalness: 0.02 }),
    ceiling: new THREE.MeshStandardMaterial({ map: ceilingMap, roughness: 0.95, metalness: 0 }),
    floor: new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.42, metalness: 0.04 }),
    lapis: new THREE.MeshStandardMaterial({ map: lapisMap, roughness: 0.58, metalness: 0.06 }),
    lapisDark: new THREE.MeshStandardMaterial({ map: lapisDarkMap, roughness: 0.5, metalness: 0.08 }),
    bronze: new THREE.MeshStandardMaterial({ color: "#a57d45", roughness: 0.4, metalness: 0.78 }),
    bronzePatina: new THREE.MeshStandardMaterial({ color: "#4f7a72", roughness: 0.62, metalness: 0.42 }),
    skylight: new THREE.MeshBasicMaterial({ map: skylightMap, toneMapped: false, fog: false }),
    skylightFrame: new THREE.MeshStandardMaterial({ color: "#d9cdb8", roughness: 0.55, metalness: 0.12 }),
    lanternGlow: new THREE.MeshBasicMaterial({ color: "#ffe4b4", toneMapped: false, fog: false }),
    lanternGlass: new THREE.MeshStandardMaterial({
      color: "#86d6dc",
      transparent: true,
      opacity: 0.34,
      roughness: 0.16,
      metalness: 0.1,
      depthWrite: false,
    }),
    plantLeaf: new THREE.MeshStandardMaterial({ color: "#5f8a62", roughness: 0.78, metalness: 0, side: THREE.DoubleSide }),
    plantStem: new THREE.MeshStandardMaterial({ color: "#6d7f58", roughness: 0.85 }),
    pot: new THREE.MeshStandardMaterial({ color: "#d9c6ae", roughness: 0.82 }),
    cushion: new THREE.MeshStandardMaterial({ color: "#3f6f7e", roughness: 0.9 }),
    lightPool: new THREE.MeshBasicMaterial({
      map: glowMap,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    }),
    dispose: () => {
      for (const texture of [ivoryMap, trimMap, ceilingMap, floorMap, lapisMap, lapisDarkMap, skylightMap, glowMap]) {
        texture.dispose();
      }
      for (const value of Object.values(materials)) {
        if (value instanceof THREE.Material) value.dispose();
      }
    },
  };
  return materials;
}

export function useHubRoomMaterials(): HubRoomMaterials {
  const materials = useMemo(() => createHubRoomMaterials(), []);
  useEffect(() => () => materials.dispose(), [materials]);
  return materials;
}

/* -------------------------------------------------------------------------- */
/* Materiales de pasaje (por tema)                                             */
/* -------------------------------------------------------------------------- */

export type { DreamcoreAtmosphere } from "@/data/hubThemes";

export interface HubCorridorMaterials {
  wall: THREE.MeshStandardMaterial;
  dado: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  frameGold: THREE.MeshStandardMaterial;
  strip: THREE.MeshBasicMaterial;
  vista: THREE.MeshBasicMaterial;
  runner: THREE.MeshStandardMaterial;
  accentGlow: THREE.MeshBasicMaterial;
  dispose: () => void;
}



/** Lee el campo opcional `theme.atmosphere` sin acoplarse al tipo de hubThemes. */
export function getThemeAtmosphere(theme: HubTheme): DreamcoreAtmosphere | null {
  return theme.atmosphere ?? null;
}

export function createCorridorMaterials(palette: HubPalette, seed: number, atmosphere: DreamcoreAtmosphere | null = null): HubCorridorMaterials {
  const wallMap = atmosphere === "poolrooms" || atmosphere === "prism-night" ? ceramicTexture(palette.wall, atmosphere==="poolrooms"?"#ab8c9e":"#7f8eac", [140,9]) : createPlasterTexture({ base: palette.wall, seed: seed + 1, repeat: [5.8, 2.2], variation: 4, blotch: 9 });
  const dadoMap = createStoneTexture({ base: palette.wallAccent, seed: seed + 2, repeat: [4, 1], variation: 5, veinCount: 12, size: 256 });
  const trimMap = createStoneTexture({ base: palette.trim, seed: seed + 3, repeat: [0.6, 0.6], variation: 3, veinCount: 6, size: 256 });
  const floorMap = atmosphere === "poolrooms" || atmosphere === "prism-night" ? ceramicTexture(palette.floor,atmosphere==="poolrooms"?"#5a9ea9":"#a3b0c5",[5,131]) : createStoneTexture({ base: palette.floor, seed: seed + 4, repeat: [2.2, 22], variation: 4, tiles: 2, veinCount: 20, size: 512 });
  const ceilingMap = createPlasterTexture({ base: palette.ceiling, seed: seed + 5, repeat: [2, 19], variation: 3, blotch: 7 });
  const vistaMap = createHorizonTexture(palette.horizon);
  const glowMap = createGlowTexture("255, 255, 255", [
    [0, 0.55],
    [0.5, 0.22],
    [1, 0],
  ]);

  const materials: HubCorridorMaterials = {
    wall: new THREE.MeshStandardMaterial({ map: wallMap, roughness: atmosphere === "poolrooms" ? .39 : .93, metalness: 0 }),
    dado: new THREE.MeshStandardMaterial({ map: dadoMap, roughness: 0.6, metalness: 0.05 }),
    trim: new THREE.MeshStandardMaterial({ map: trimMap, roughness: 0.7, metalness: 0.04 }),
    floor: new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.4, metalness: 0.05 }),
    ceiling: new THREE.MeshStandardMaterial({ map: ceilingMap, roughness: 0.95, metalness: 0 }),
    frame: new THREE.MeshStandardMaterial({ color: palette.frame, roughness: 0.55, metalness: 0.08 }),
    frameGold: new THREE.MeshStandardMaterial({ color: palette.frameGold, roughness: 0.36, metalness: atmosphere ? .08 : .55 }),
    strip: new THREE.MeshBasicMaterial({ color: palette.glow, toneMapped: false, fog: false }),
    vista: new THREE.MeshBasicMaterial({ map: vistaMap, toneMapped: false, fog: false }),
    runner: new THREE.MeshStandardMaterial({ color: atmosphere === "poolrooms" ? "#dce6e1" : atmosphere === "blue-garden" ? "#617f83" : atmosphere==="cloud-room"?"#dce5f3":atmosphere==="golden-field"?"#ded4ad":atmosphere==="violet-field"?"#8a81a8":palette.wallAccent, roughness: 0.7, metalness: 0.05 }),
    accentGlow: new THREE.MeshBasicMaterial({
      map: glowMap,
      color: palette.glow,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    }),

    dispose: () => {
      for (const texture of [wallMap, dadoMap, trimMap, floorMap, ceilingMap, vistaMap, glowMap]) {
        texture.dispose();
      }
      for (const value of Object.values(materials)) {
        if (value instanceof THREE.Material) value.dispose();
      }
    },
  };
  return materials;
}

/** Materiales de pasaje memorizados por tema; se liberan al cambiar de tema. */
export function useCorridorMaterials(theme: HubTheme): HubCorridorMaterials {
  const seed = useMemo(() => {
    let hash = 17;
    for (let i = 0; i < theme.id.length; i += 1) hash = (hash * 31 + theme.id.charCodeAt(i)) >>> 0;
    return hash % 9973;
  }, [theme.id]);
  const atmosphere = getThemeAtmosphere(theme);
  const materials = useMemo(() => createCorridorMaterials(theme.palette, seed, atmosphere), [atmosphere, theme.palette, seed]);
  useEffect(() => () => materials.dispose(), [materials]);
  return materials;
}
