"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRACOTTA_SPACE } from "@/data/terracotta";
import type { GalleryMaterials } from "./materials";

interface NicheGeometries {
  panel: THREE.ShapeGeometry;
  trim: THREE.ExtrudeGeometry;
}

function createNicheGeometries(): NicheGeometries {
  const { radius, trimOuterRadius, springY, baseY, trimDepth, curveSegments } = TERRACOTTA_SPACE.endNiche;

  const panelShape = new THREE.Shape();
  panelShape.moveTo(-radius, baseY);
  panelShape.lineTo(-radius, springY);
  panelShape.absarc(0, springY, radius, Math.PI, 0, true);
  panelShape.lineTo(radius, baseY);
  panelShape.closePath();

  const panel = new THREE.ShapeGeometry(panelShape, curveSegments);
  // UV normalizadas al rectángulo que envuelve el nicho para el degradado vertical.
  const position = panel.attributes.position;
  const uv = panel.attributes.uv;
  const topY = springY + radius;
  for (let i = 0; i < position.count; i += 1) {
    const u = (position.getX(i) + radius) / (radius * 2);
    const v = (position.getY(i) - baseY) / (topY - baseY);
    uv.setXY(i, THREE.MathUtils.clamp(u, 0, 1), THREE.MathUtils.clamp(v, 0, 1));
  }
  uv.needsUpdate = true;

  const trimShape = new THREE.Shape();
  trimShape.moveTo(-trimOuterRadius, baseY);
  trimShape.lineTo(-trimOuterRadius, springY);
  trimShape.absarc(0, springY, trimOuterRadius, Math.PI, 0, true);
  trimShape.lineTo(trimOuterRadius, baseY);
  trimShape.lineTo(radius, baseY);
  trimShape.lineTo(radius, springY);
  trimShape.absarc(0, springY, radius, 0, Math.PI, false);
  trimShape.lineTo(-radius, baseY);
  trimShape.closePath();

  const trim = new THREE.ExtrudeGeometry(trimShape, {
    depth: trimDepth,
    bevelEnabled: false,
    curveSegments,
  });

  return { panel, trim };
}

/** Remate del eje de la nave: arco luminoso de piedra calma sobre el muro de fondo. */
export function EndNiche({ materials }: { readonly materials: GalleryMaterials }) {
  const geometries = useMemo(() => createNicheGeometries(), []);
  const wallZ = TERRACOTTA_SPACE.farZ;

  return (
    <group>
      <mesh geometry={geometries.panel} material={materials.niche} position={[0, 0, wallZ + 0.014]} />
      <mesh
        geometry={geometries.trim}
        material={materials.trim}
        position={[0, 0, wallZ - 0.02]}
        receiveShadow
      />
    </group>
  );
}
