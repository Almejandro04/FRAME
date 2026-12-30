"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HUB_SLOTS, type DoorSlot, type Heading } from "@/data/hubSpace";
import type { HubPhase } from "@/data/hubState";
import type { HubDoor } from "@/data/hubThemes";
import { Corridor } from "./Corridor";
import { HubCameraRig } from "./HubCameraRig";
import { RoomArchitecture } from "./RoomArchitecture";
import { useHubRoomMaterials } from "./hubMaterials";

interface HubSceneProps {
  readonly phase: HubPhase;
  readonly heading: Heading;
  readonly station: number;
  readonly doors: readonly HubDoor[];
  readonly reducedMotion: boolean;
  readonly onIntroDone: () => void;
  readonly onTurnDone: () => void;
  readonly onArrive: () => void;
  readonly onSelectSlot: (slot: DoorSlot) => void;
  readonly onReady: () => void;
}

function SceneReady({ onReady }: { readonly onReady: () => void }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
    onReady();
  }, [invalidate, onReady]);
  return null;
}

/** Atrio en Three.js: patio de piedra y cuatro pasajes físicos independientes. */
export function HubScene({
  phase,
  heading,
  station,
  doors,
  reducedMotion,
  onIntroDone,
  onTurnDone,
  onArrive,
  onSelectSlot,
  onReady,
}: HubSceneProps) {
  const materials = useHubRoomMaterials();
  const compact = useThree(s => s.size.width < 900);
  const sunTarget = useMemo(() => {
    const target = new THREE.Object3D();
    target.position.set(0, 0, 0);
    target.updateMatrixWorld();
    return target;
  }, []);

  return (
    <>
      <color attach="background" args={["#e7dccb"]} />
      <fogExp2 attach="fog" args={["#e7dccb", 0.043]} />

      {/* Luz difusa y cálida: cielo del lucernario + sol suave con sombras. */}
      <hemisphereLight args={["#f7f0e2", "#a08d72", 1.45]} />
      <ambientLight color="#fff4e2" intensity={0.45} />
      <primitive object={sunTarget} />
      <directionalLight
        color="#fff0d4"
        intensity={1.7}
        position={[7, 16, 5]}
        target={sunTarget}
        castShadow
        shadow-mapSize-width={compact ? 1024 : 2048}
        shadow-mapSize-height={compact ? 1024 : 2048}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={46}
        shadow-bias={-0.0005}
        shadow-normalBias={0.035}
      />
      <pointLight position={[0, 6.6, 0]} color="#ffe2b8" intensity={82} distance={28} decay={2} />

      <RoomArchitecture materials={materials} interactive={phase === "room"} onSelectSlot={onSelectSlot} />

      {HUB_SLOTS.map((info) => (
        <Corridor
          key={info.slot}
          slot={info.slot}
          heading={info.heading}
          theme={doors[info.slot].theme}
        />
      ))}

      <HubCameraRig
        phase={phase}
        heading={heading}
        station={station}
        doors={doors}
        reducedMotion={reducedMotion}
        onIntroDone={onIntroDone}
        onTurnDone={onTurnDone}
        onArrive={onArrive}
      />
      <SceneReady onReady={onReady} />
    </>
  );
}
