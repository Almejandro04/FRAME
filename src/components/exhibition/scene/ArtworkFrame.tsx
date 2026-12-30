"use client";

import { useEffect, useMemo } from "react";
import { useLoader, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { TERRACOTTA_PALETTE as P, TERRACOTTA_SPACE as S, getPaintingSize } from "@/data/terracotta";
import type { Artwork } from "@/data/works";
import type { GalleryMaterials } from "./materials";

interface ArtworkFrameProps {
  readonly work: Artwork;
  readonly z: number;
  readonly station: number;
  readonly onSelect: (station: number) => void;
  readonly materials: Pick<GalleryMaterials, "artGlow">;
}

/**
 * Marco de nogal con junquillo dorado, lienzo sin sombrear (MeshBasicMaterial
 * + textura sRGB) para conservar el color original de la pintura y halo cálido
 * sobre el muro. El tamaño se deriva de la proporción intrínseca del asset.
 */
export function ArtworkFrame({ work, z, station, onSelect, materials }: ArtworkFrameProps) {
  const texture = useLoader(THREE.TextureLoader, work.image);

  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  }, [texture]);

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  const { width: artW, height: artH } = useMemo(
    () => getPaintingSize(work.imageWidth, work.imageHeight),
    [work.imageWidth, work.imageHeight],
  );

  const { frameBorder: border, frameLip: lip, frameDepth, paintingZ, backingZ } = S.artwork;
  const outerW = artW + border * 2;
  const outerH = artH + border * 2;
  const lipW = artW + lip * 2;
  const lipZ = frameDepth + 0.002;
  const accent = S.lighting.artAccentOffset;
  const glow = S.artwork.glowSize;

  const handleSelect = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "";
    onSelect(station);
  };

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };

  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "";
  };

  return (
    <group>
      {/* Halo cálido sobre el muro, 14 mm por delante para evitar coplanaridad. */}
      <mesh
        position={[S.artwork.wallX + S.artwork.glowOffsetX, S.artwork.glowCenterY, z]}
        rotation={[0, Math.PI / 2, 0]}
        material={materials.artGlow}
        renderOrder={1}
      >
        <planeGeometry args={[glow[0], glow[1]]} />
      </mesh>

      {/* Luz de acento neutra-cálida sobre el marco y el muro. */}
      <pointLight
        position={[accent[0], accent[1], z + accent[2]]}
        color={P.lightNeutral}
        intensity={S.lighting.artAccentIntensity}
        distance={S.lighting.artAccentDistance}
        decay={S.lighting.artAccentDecay}
      />

      <group
        position={[S.artwork.wallX + S.artwork.frameLift, S.artwork.centerY, z]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={handleSelect}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* Respaldo oscuro del lienzo. */}
        <mesh position={[0, 0, backingZ]} castShadow>
          <boxGeometry args={[artW + 0.01, artH + 0.01, 0.02]} />
          <meshStandardMaterial color={P.frameBack} roughness={0.92} metalness={0} />
        </mesh>

        {/* Lienzo: proporción original y color sin tocar. */}
        <mesh position={[0, 0, paintingZ]}>
          <planeGeometry args={[artW, artH]} />
          <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
        </mesh>

        {/* Marco de nogal: cuatro barras que se tocan sin solaparse. */}
        <mesh position={[0, artH / 2 + border / 2, frameDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[outerW, border, frameDepth]} />
          <meshStandardMaterial color={P.frameWalnut} roughness={0.58} metalness={0.05} />
        </mesh>
        <mesh position={[0, -(artH / 2 + border / 2), frameDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[outerW, border, frameDepth]} />
          <meshStandardMaterial color={P.frameWalnut} roughness={0.58} metalness={0.05} />
        </mesh>
        <mesh position={[-(artW / 2 + border / 2), 0, frameDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[border, artH, frameDepth]} />
          <meshStandardMaterial color={P.frameWalnut} roughness={0.58} metalness={0.05} />
        </mesh>
        <mesh position={[artW / 2 + border / 2, 0, frameDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[border, artH, frameDepth]} />
          <meshStandardMaterial color={P.frameWalnut} roughness={0.58} metalness={0.05} />
        </mesh>

        {/* Junquillo dorado sobre el canto interior del marco. */}
        <mesh position={[0, artH / 2 + lip / 2, lipZ]}>
          <boxGeometry args={[lipW, lip, 0.014]} />
          <meshStandardMaterial color={P.frameGold} roughness={0.36} metalness={0.45} />
        </mesh>
        <mesh position={[0, -(artH / 2 + lip / 2), lipZ]}>
          <boxGeometry args={[lipW, lip, 0.014]} />
          <meshStandardMaterial color={P.frameGold} roughness={0.36} metalness={0.45} />
        </mesh>
        <mesh position={[-(artW / 2 + lip / 2), 0, lipZ]}>
          <boxGeometry args={[lip, artH, 0.014]} />
          <meshStandardMaterial color={P.frameGold} roughness={0.36} metalness={0.45} />
        </mesh>
        <mesh position={[artW / 2 + lip / 2, 0, lipZ]}>
          <boxGeometry args={[lip, artH, 0.014]} />
          <meshStandardMaterial color={P.frameGold} roughness={0.36} metalness={0.45} />
        </mesh>
      </group>
    </group>
  );
}
