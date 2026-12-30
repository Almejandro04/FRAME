"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TERRACOTTA_SPACE as S } from "@/data/terracotta";
import type { Artwork } from "@/data/works";
import { GalleryScene } from "./GalleryScene";

/**
 * Escucha la pérdida real de contexto WebGL mientras el lienzo está vivo.
 * El cleanup retira el listener antes de que el Canvas se desmonte, de modo
 * que la liberación intencionada del contexto al cambiar a la vista de lectura
 * no se interpreta como un fallo de la sala.
 */
function ContextGuard({ onFailure }: { readonly onFailure: () => void }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    return () => canvas.removeEventListener("webglcontextlost", handleLost);
  }, [gl, onFailure]);

  return null;
}

interface GalleryCanvasProps {
  readonly station: number;
  readonly works: readonly Artwork[];
  readonly reducedMotion: boolean;
  readonly onReady: () => void;
  readonly onFailure: () => void;
  readonly onSelectArtwork: (station: number) => void;
}

/** Lienzo WebGL de la sala Terracota. Se carga solo en cliente. */
export default function GalleryCanvas({
  station,
  works,
  reducedMotion,
  onReady,
  onFailure,
  onSelectArtwork,
}: GalleryCanvasProps) {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.6]}
      frameloop="demand"
      camera={{ fov: 50, near: 0.08, far: 120, position: [-0.6, 2.5, 9.4] }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        stencil: false,
        failIfMajorPerformanceCaveat: false,
      }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = S.lighting.exposure;
        gl.domElement.setAttribute("aria-hidden", "true");
      }}
    >
      <ContextGuard onFailure={onFailure} />
      <Suspense fallback={null}>
        <GalleryScene
          station={station}
          works={works}
          reducedMotion={reducedMotion}
          onReady={onReady}
          onSelectArtwork={onSelectArtwork}
        />
      </Suspense>
    </Canvas>
  );
}
