"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRACOTTA_SPACE } from "@/data/terracotta";
import type { GalleryMaterials } from "./materials";

export interface RibGeometries {
  rib: THREE.ExtrudeGeometry;
  trim: THREE.ExtrudeGeometry;
}

/**
 * Geometría de un arco de medio punto macizo y de su bocel de piedra clara.
 *
 * - El arco es una sola extrusión (contorno continuo, sin caras interiores
 *   duplicadas). Se incrusta 6 cm en suelo, techo y muros para no compartir
 *   planos coplanares con ellos.
 * - El bocel es más profundo que el arco (0,68 frente a 0,56) y su radio
 *   interior es 1,5 cm menor: envuelve el canto sin coincidir en ningún plano,
 *   de modo que los arcos repetidos no producen z-fighting.
 */
export function createRibGeometries(): RibGeometries {
  const {
    radius,
    trimInnerRadius,
    trimOuterRadius,
    springY,
    halfWidth,
    thickness,
    trimThickness,
    baseY,
    topY,
    curveSegments,
  } = TERRACOTTA_SPACE.rib;

  const ribShape = new THREE.Shape();
  ribShape.moveTo(-halfWidth, baseY);
  ribShape.lineTo(-radius, baseY);
  ribShape.lineTo(-radius, springY);
  ribShape.absarc(0, springY, radius, Math.PI, 0, true);
  ribShape.lineTo(radius, baseY);
  ribShape.lineTo(halfWidth, baseY);
  ribShape.lineTo(halfWidth, topY);
  ribShape.lineTo(-halfWidth, topY);
  ribShape.closePath();

  const rib = new THREE.ExtrudeGeometry(ribShape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments,
  });
  rib.translate(0, 0, -thickness / 2);
  rib.computeVertexNormals();

  const trimShape = new THREE.Shape();
  trimShape.moveTo(-trimOuterRadius, baseY);
  trimShape.lineTo(-trimOuterRadius, springY);
  trimShape.absarc(0, springY, trimOuterRadius, Math.PI, 0, true);
  trimShape.lineTo(trimOuterRadius, baseY);
  trimShape.lineTo(trimInnerRadius, baseY);
  trimShape.lineTo(trimInnerRadius, springY);
  trimShape.absarc(0, springY, trimInnerRadius, 0, Math.PI, false);
  trimShape.lineTo(-trimInnerRadius, baseY);
  trimShape.closePath();

  const trim = new THREE.ExtrudeGeometry(trimShape, {
    depth: trimThickness,
    bevelEnabled: false,
    curveSegments,
  });
  trim.translate(0, 0, -trimThickness / 2);
  trim.computeVertexNormals();

  return { rib, trim };
}

interface ArchRibProps {
  readonly z: number;
  readonly geometries: RibGeometries;
  readonly materials: Pick<GalleryMaterials, "rib" | "trim">;
}

/** Un arco completo: muro-calado de arcilla y bocel de piedra. */
export function ArchRib({ z, geometries, materials }: ArchRibProps) {
  return (
    <group position={[0, 0, z]} onClick={(event) => event.stopPropagation()} onPointerOver={(event) => event.stopPropagation()}>
      <mesh geometry={geometries.rib} material={materials.rib} castShadow receiveShadow />
      <mesh geometry={geometries.trim} material={materials.trim} castShadow receiveShadow />
    </group>
  );
}

/** Serie rítmica de arcos a lo largo de la nave. */
export function Arcade({ materials }: { readonly materials: GalleryMaterials }) {
  const geometries = useMemo(() => createRibGeometries(), []);

  return (
    <>
      {TERRACOTTA_SPACE.rib.z.map((z) => (
        <ArchRib key={z} z={z} geometries={geometries} materials={materials} />
      ))}
    </>
  );
}
