"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRACOTTA_SPACE as S } from "@/data/terracotta";
import { Arcade } from "./ArchRib";
import { EndNiche } from "./EndNiche";
import type { GalleryMaterials } from "./materials";

interface ShellGeometries {
  floor: THREE.BoxGeometry;
  ceiling: THREE.BoxGeometry;
  wall: THREE.BoxGeometry;
  baseboard: THREE.BoxGeometry;
  endWall: THREE.BoxGeometry;
  lightStrip: THREE.BoxGeometry;
  floorPool: THREE.PlaneGeometry;
  ceilingPool: THREE.PlaneGeometry;
}

function createShellGeometries(): ShellGeometries {
  const length = S.nearZ - S.farZ;
  const outerWidth = (S.halfWidth + S.wallThickness) * 2;
  const pool = S.bays.floorPoolSize;

  return {
    floor: new THREE.BoxGeometry(outerWidth, S.shellThickness, length + 0.6),
    ceiling: new THREE.BoxGeometry(outerWidth, S.shellThickness, length + 0.6),
    wall: new THREE.BoxGeometry(S.wallThickness, S.ceilingHeight + 0.2, length),
    baseboard: new THREE.BoxGeometry(0.06, 0.2, length),
    endWall: new THREE.BoxGeometry(outerWidth, S.ceilingHeight + 0.2, 0.4),
    lightStrip: new THREE.BoxGeometry(S.bays.lightStripWidth, 0.05, S.bays.lightStripLength),
    floorPool: new THREE.PlaneGeometry(pool[0], pool[1]),
    ceilingPool: new THREE.PlaneGeometry(5.9, 5.4),
  };
}

/**
 * Nave Terracota: suelo de piedra clara, muros de arcilla rosada, techo de
 * yeso, crujías con lucernario, arcos rítmicos y nicho luminoso al fondo.
 */
export function GalleryArchitecture({ materials }: { readonly materials: GalleryMaterials }) {
  const geometries = useMemo(() => createShellGeometries(), []);

  const centerZ = (S.nearZ + S.farZ) / 2;
  const wallX = S.halfWidth + S.wallThickness / 2;
  const baseboardX = S.halfWidth - 0.03;

  return (
    <group>
      {/* Suelo y techo: caras interiores en y = 0 y y = ceilingHeight. */}
      <mesh
        geometry={geometries.floor}
        material={materials.floor}
        position={[0, -S.shellThickness / 2, centerZ]}
        receiveShadow
      />
      <mesh
        geometry={geometries.ceiling}
        material={materials.ceiling}
        position={[0, S.ceilingHeight + S.shellThickness / 2, centerZ]}
        receiveShadow
      />

      {/* Muros laterales continuos; los arcos se incrustan 16 cm en ellos. */}
      <mesh
        geometry={geometries.wall}
        material={materials.wall}
        position={[-wallX, 3.1, centerZ]}
        receiveShadow
      />
      <mesh
        geometry={geometries.wall}
        material={materials.wall}
        position={[wallX, 3.1, centerZ]}
        receiveShadow
      />

      {/* Zócalo de piedra clara, 6 cm por delante del muro. */}
      <mesh
        geometry={geometries.baseboard}
        material={materials.baseboard}
        position={[-baseboardX, 0.1, centerZ]}
        receiveShadow
      />
      <mesh
        geometry={geometries.baseboard}
        material={materials.baseboard}
        position={[baseboardX, 0.1, centerZ]}
        receiveShadow
      />

      {/* Muro de fondo y nicho luminoso. */}
      <mesh
        geometry={geometries.endWall}
        material={materials.endWall}
        position={[0, 3.15, S.farZ - 0.2]}
        receiveShadow
      />
      <EndNiche materials={materials} />

      {/* Arcos de la nave. */}
      <Arcade materials={materials} />

      {/* Una crujía = lucernario + halo en techo + charco de luz en el suelo. */}
      {S.bays.centerZ.map((z) => (
        <group key={z}>
          <mesh
            geometry={geometries.lightStrip}
            material={materials.strip}
            position={[0, S.bays.lightStripY, z]}
          />
          <mesh
            geometry={geometries.ceilingPool}
            material={materials.ceilingPool}
            position={[0, S.bays.ceilingGlowY, z]}
            rotation={[Math.PI / 2, 0, 0]}
            renderOrder={1}
          />
          <mesh
            geometry={geometries.floorPool}
            material={materials.floorPool}
            position={[0, S.bays.floorPoolY, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={1}
          />
        </group>
      ))}
    </group>
  );
}
