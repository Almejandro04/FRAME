"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HUB_SLOTS, headingDirection, type DoorSlot, type Heading } from "@/data/hubSpace";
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
  readonly onStationSettled: (station: number) => void;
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
  onStationSettled,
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

  const hemiRef=useRef<THREE.HemisphereLight>(null);
  const fogColors = useMemo(() => ({neutral: new THREE.Color("#e7dccb"), destination: new THREE.Color(), sky:new THREE.Color("#f7f0e2"), ground:new THREE.Color("#a08d72"), targetSky:new THREE.Color(), targetGround:new THREE.Color()}), []);
  useFrame(({scene,camera})=>{
    const fog=scene.fog;if(!(fog instanceof THREE.FogExp2))return;
    const dir=headingDirection(heading),along=camera.position.x*dir[0]+camera.position.z*dir[2];
    const t=Math.max(0,Math.min(1,(along-3.7)/2.6));
    const theme=doors[heading].theme;
    fogColors.destination.set(theme.palette.haze);
    fog.color.copy(fogColors.neutral).lerp(fogColors.destination,t);
    if (scene.background instanceof THREE.Color) scene.background.copy(fog.color);
    const hemi=hemiRef.current;
    if(hemi){hemi.color.copy(fogColors.sky).lerp(fogColors.targetSky.set(theme.palette.hemiSky),t);hemi.groundColor.copy(fogColors.ground).lerp(fogColors.targetGround.set(theme.palette.hemiGround),t);}
    fog.density=.043+((theme.atmosphere==="blue-garden"?.031:theme.atmosphere==="poolrooms"?.030:theme.atmosphere?.startsWith("prism")?.026:theme.atmosphere?.endsWith("field")?.029:theme.atmosphere==="cloud-room"?.028:.041)-.043)*t;
  });

  return (
    <>
      <color attach="background" args={["#e7dccb"]} />
      <fogExp2 attach="fog" args={["#e7dccb", 0.043]} />

      {/* Luz difusa y cálida: cielo del lucernario + sol suave con sombras. */}
      <hemisphereLight ref={hemiRef} args={["#f7f0e2", "#a08d72", 1.45]} />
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
          onStationSettled={onStationSettled}
      />
      <SceneReady onReady={onReady} />
    </>
  );
}
