"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRACOTTA_PALETTE as P } from "@/data/terracotta";
import { createGlowTexture, createPlasterTexture, createStoneTexture } from "./textures";

export interface GalleryMaterials {
  wall: THREE.MeshStandardMaterial;
  rib: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  endWall: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  niche: THREE.MeshBasicMaterial;
  strip: THREE.MeshBasicMaterial;
  artGlow: THREE.MeshBasicMaterial;
  floorPool: THREE.MeshBasicMaterial;
  ceilingPool: THREE.MeshBasicMaterial;
}

/**
 * Materiales de la sala. Se crean una sola vez por montaje del Canvas.
 * Las texturas procedurales aportan grano de yeso y losas de piedra sin
 * depender de imágenes externas.
 */
export function useGalleryMaterials(): GalleryMaterials {
  return useMemo(() => {
    const wallMap = createPlasterTexture({
      base: P.wall,
      seed: 11,
      repeat: [10, 2],
      variation: 5,
      blotch: 13,
    });
    const ribMap = createPlasterTexture({
      base: P.rib,
      seed: 23,
      repeat: [0.3, 0.3],
      variation: 5,
      blotch: 14,
    });
    const ceilingMap = createPlasterTexture({
      base: P.ceiling,
      seed: 37,
      repeat: [2.4, 9],
      variation: 4,
      blotch: 10,
    });
    const floorMap = createStoneTexture({
      base: P.floor,
      seed: 5,
      repeat: [2.3, 13.8],
      variation: 4,
      tiles: 2,
      veinCount: 22,
    });
    const trimMap = createStoneTexture({
      base: P.trim,
      seed: 71,
      repeat: [0.42, 0.42],
      variation: 3,
      tiles: 0,
      veinCount: 6,
    });
    const endWallMap = createPlasterTexture({
      base: P.endWall,
      seed: 53,
      repeat: [3, 2],
      variation: 5,
      blotch: 12,
    });

    const glowMap = createGlowTexture("255, 224, 188", [
      [0, 0.92],
      [0.4, 0.42],
      [1, 0],
    ]);
    const floorPoolMap = createGlowTexture("255, 216, 178", [
      [0, 0.85],
      [0.48, 0.32],
      [1, 0],
    ]);
    const ceilingPoolMap = createGlowTexture("255, 233, 205", [
      [0, 0.9],
      [0.5, 0.35],
      [1, 0],
    ]);
    const nicheCanvas = document.createElement("canvas");
    nicheCanvas.width = 64;
    nicheCanvas.height = 128;
    const nicheContext = nicheCanvas.getContext("2d");
    if (nicheContext) {
      const gradient = nicheContext.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, "#fff8ee");
      gradient.addColorStop(0.55, P.niche);
      gradient.addColorStop(1, "#e2c4b1");
      nicheContext.fillStyle = gradient;
      nicheContext.fillRect(0, 0, 64, 128);
    }
    const nicheMap = new THREE.CanvasTexture(nicheCanvas);
    nicheMap.colorSpace = THREE.SRGBColorSpace;

    return {
      wall: new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.94, metalness: 0 }),
      rib: new THREE.MeshStandardMaterial({ map: ribMap, roughness: 0.92, metalness: 0 }),
      trim: new THREE.MeshStandardMaterial({ map: trimMap, roughness: 0.78, metalness: 0 }),
      floor: new THREE.MeshStandardMaterial({ map: floorMap, roughness: 0.5, metalness: 0.03 }),
      ceiling: new THREE.MeshStandardMaterial({ map: ceilingMap, roughness: 0.98, metalness: 0 }),
      baseboard: new THREE.MeshStandardMaterial({ color: P.baseboard, roughness: 0.82, metalness: 0 }),
      endWall: new THREE.MeshStandardMaterial({ map: endWallMap, roughness: 0.94, metalness: 0 }),
      plinth: new THREE.MeshStandardMaterial({ color: P.plinth, roughness: 0.8, metalness: 0 }),
      niche: new THREE.MeshBasicMaterial({ map: nicheMap, toneMapped: false }),
      strip: new THREE.MeshBasicMaterial({ color: P.lightStrip, toneMapped: false }),
      artGlow: new THREE.MeshBasicMaterial({
        map: glowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.86,
        toneMapped: false,
      }),
      floorPool: new THREE.MeshBasicMaterial({
        map: floorPoolMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
        toneMapped: false,
      }),
      ceilingPool: new THREE.MeshBasicMaterial({
        map: ceilingPoolMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
        toneMapped: false,
      }),
    };
  }, []);
}
