"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { TERRACOTTA_PALETTE as P, TERRACOTTA_SPACE as S } from "@/data/terracotta";

/**
 * Luz cálida y neutral: hemisférica de cielo raso + seis puntos en los
 * lucernarios + un sol suave con sombras para dar profundidad a los arcos.
 * Las obras usan material sin sombrear, así que esta luz no altera su color.
 */
export function GalleryLights() {
  const sun = S.lighting.sun;
  const target = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    target.position.set(sun.target[0], sun.target[1], sun.target[2]);
    target.updateMatrixWorld();
  }, [sun.target, target]);

  return (
    <>
      <hemisphereLight
        args={[P.lightNeutral, P.hemisphereGround, S.lighting.hemisphereIntensity]}
      />
      <ambientLight color={P.lightNeutral} intensity={S.lighting.ambientIntensity} />

      <primitive object={target} />
      <directionalLight
        color={P.lightWarm}
        intensity={sun.intensity}
        position={[sun.position[0], sun.position[1], sun.position[2]]}
        target={target}
        castShadow
        shadow-mapSize-width={sun.shadowMapSize}
        shadow-mapSize-height={sun.shadowMapSize}
        shadow-camera-left={sun.shadowBounds.left}
        shadow-camera-right={sun.shadowBounds.right}
        shadow-camera-top={sun.shadowBounds.top}
        shadow-camera-bottom={sun.shadowBounds.bottom}
        shadow-camera-near={sun.shadowBounds.near}
        shadow-camera-far={sun.shadowBounds.far}
        shadow-bias={sun.shadowBias}
        shadow-normalBias={sun.shadowNormalBias}
      />

      {S.bays.centerZ.map((z) => (
        <pointLight
          key={z}
          position={[0, S.lighting.bayLightY, z]}
          color={P.lightWarm}
          intensity={S.lighting.bayLightIntensity}
          distance={S.lighting.bayLightDistance}
          decay={S.lighting.bayLightDecay}
        />
      ))}
    </>
  );
}
