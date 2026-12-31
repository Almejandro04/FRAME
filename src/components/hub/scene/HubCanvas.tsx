"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { DoorSlot, Heading } from "@/data/hubSpace";
import type { HubPhase } from "@/data/hubState";
import type { HubDoor } from "@/data/hubThemes";
import { HubScene } from "./HubScene";

/** Deriva al modo estático si el contexto WebGL se pierde mientras el lienzo sigue vivo. */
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

interface HubCanvasProps {
  readonly phase: HubPhase;
  readonly heading: Heading;
  readonly station: number;
  readonly doors: readonly HubDoor[];
  readonly reducedMotion: boolean;
  readonly onIntroDone: () => void;
  readonly onTurnDone: () => void;
  readonly onArrive: () => void;
  readonly onStationSettled: (station: number) => void;
  readonly onSelectSlot: (slot: DoorSlot) => void;
  readonly onReady: () => void;
  readonly onFailure: () => void;
}

/** Lienzo WebGL del Atrio. Se carga solo en cliente. */
export default function HubCanvas({
  phase,
  heading,
  station,
  doors,
  reducedMotion,
  onIntroDone,
  onTurnDone,
  onArrive,
  onStationSettled,
  onSelectSlot,
  onReady,
  onFailure,
}: HubCanvasProps) {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.5]}
      frameloop="demand"
      camera={{ fov: 58, near: 0.08, far: 180, position: [0, 1.65, 0] }}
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
        gl.toneMappingExposure = 1.05;
        gl.domElement.setAttribute("aria-hidden", "true");
      }}
    >
      <ContextGuard onFailure={onFailure} />
      <Suspense fallback={null}>
        <HubScene
          phase={phase}
          heading={heading}
          station={station}
          doors={doors}
          reducedMotion={reducedMotion}
          onIntroDone={onIntroDone}
          onTurnDone={onTurnDone}
          onArrive={onArrive}
          onStationSettled={onStationSettled}
          onSelectSlot={onSelectSlot}
          onReady={onReady}
        />
      </Suspense>
    </Canvas>
  );
}
