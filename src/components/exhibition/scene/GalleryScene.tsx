"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { TERRACOTTA_PALETTE as P, TERRACOTTA_SPACE as S, ARTWORK_Z } from "@/data/terracotta";
import type { Artwork } from "@/data/works";
import { ArtworkFrame } from "./ArtworkFrame";
import { CameraRig } from "./CameraRig";
import { GalleryArchitecture } from "./GalleryArchitecture";
import { GalleryLights } from "./GalleryLights";
import { useGalleryMaterials } from "./materials";

interface GallerySceneProps {
  readonly station: number;
  readonly works: readonly Artwork[];
  readonly reducedMotion: boolean;
  readonly onReady: () => void;
  readonly onSelectArtwork: (station: number) => void;
}

function SceneReady({ onReady }: { readonly onReady: () => void }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
    onReady();
  }, [invalidate, onReady]);
  return null;
}

/** Contenido 3D de la sala (debe vivir dentro de <Canvas> y de <Suspense>). */
export function GalleryScene({
  station,
  works,
  reducedMotion,
  onReady,
  onSelectArtwork,
}: GallerySceneProps) {
  const materials = useGalleryMaterials();

  return (
    <>
      <color attach="background" args={[P.haze]} />
      <fogExp2 attach="fog" args={[P.haze, S.lighting.fogDensity]} />

      <GalleryLights />
      <GalleryArchitecture materials={materials} />

      {works.map((work, index) => (
        <ArtworkFrame
          key={work.id}
          work={work}
          z={ARTWORK_Z[index]}
          station={index + 1}
          onSelect={onSelectArtwork}
          materials={materials}
        />
      ))}

      <CameraRig station={station} reducedMotion={reducedMotion} />
      <SceneReady onReady={onReady} />
    </>
  );
}
