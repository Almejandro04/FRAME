"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  DURATIONS,
  clamp01,
  easeInOutCubic,
  getCorridorPose,
  getAxialPose,
  getIntroPose,
  getRoomPose,
  getRoomFov,
  getTravelPose,
  getStationMotion,
  stationTravelDuration,
  type HubCameraPose,
  type HubViewport,
} from "@/data/hubCamera";
import { headingDirection, type Heading } from "@/data/hubSpace";
import type { HubPhase } from "@/data/hubState";
import { getThemeWorks, type HubDoor } from "@/data/hubThemes";
import type { Artwork } from "@/data/works";

interface HubCameraRigProps {
  readonly phase: HubPhase;
  readonly heading: Heading;
  readonly station: number;
  readonly doors: readonly HubDoor[];
  readonly reducedMotion: boolean;
  readonly onIntroDone: () => void;
  readonly onTurnDone: () => void;
  readonly onArrive: () => void;
  readonly onStationSettled: (station: number) => void;
}

interface CameraKeyframe {
  readonly position: THREE.Vector3;
  readonly quaternion: THREE.Quaternion;
  readonly fov: number;
  readonly film: number;
}

type Animation =
  | { readonly kind: "intro"; elapsed: number }
  | { readonly kind: "navigate"; elapsed: number; readonly frames: readonly CameraKeyframe[]; readonly duration: number; readonly departureOffset: THREE.Vector3; readonly arrivalOffset: THREE.Vector3; readonly destination: "station" | "return" }
  | {
      readonly kind: "rotate";
      elapsed: number;
      readonly duration: number;
      readonly fromPos: THREE.Vector3;
      readonly toPos: THREE.Vector3;
      readonly fromQuat: THREE.Quaternion;
      readonly toQuat: THREE.Quaternion;
      readonly fromFov: number;
      readonly toFov: number;
      readonly fromFilm: number;
      readonly toFilm: number;
      /** Si existe, encadena el viaje hacia el pasaje al terminar el giro. */
      readonly thenTravelTo: Heading | null;
    }
  | {
      readonly kind: "travel";
      elapsed: number;
      readonly duration: number;
      readonly heading: Heading;
      readonly direction: "enter" | "return";
    };

function applyPose(camera: THREE.PerspectiveCamera, pose: HubCameraPose, aspect: number) {
  camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
  camera.fov = pose.fov;
  camera.aspect = aspect;
  camera.filmOffset = pose.filmOffset;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/**
 * Rig de cámara del Atrio. Con `frameloop="demand"` solo pide fotogramas
 * mientras dura una animación (intro, giro de 90° o viaje por la puerta).
 */
export function HubCameraRig({
  phase,
  heading,
  station,
  doors,
  reducedMotion,
  onIntroDone,
  onTurnDone,
  onArrive,
  onStationSettled,
}: HubCameraRigProps) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  const ghost = useMemo(() => new THREE.PerspectiveCamera(), []);
  const turnScratch = useMemo(() => new THREE.Quaternion(), []);
  const animation = useRef<Animation | null>(null);
  const animationClock = useRef<{ current: Animation; started: number } | null>(null);
  const prevPhase = useRef<HubPhase | null>(null);
  const prevHeading = useRef<Heading>(heading);
  const prevStation = useRef(station);
  const stationRef = useRef(station);
  stationRef.current = station;
  const sizeRef = useRef<HubViewport>({ width: size.width, height: size.height });
  const previousViewport = useRef<HubViewport>({ width: size.width, height: size.height });
  const doorsRef = useRef(doors);
  const onIntroDoneRef = useRef(onIntroDone);
  const onArriveRef = useRef(onArrive);
  const onStationSettledRef = useRef(onStationSettled);
  const onTurnDoneRef = useRef(onTurnDone);
  sizeRef.current = { width: size.width, height: size.height };
  doorsRef.current = doors;
  onIntroDoneRef.current = onIntroDone;
  onArriveRef.current = onArrive;
  onStationSettledRef.current = onStationSettled;
  onTurnDoneRef.current = onTurnDone;

  const aspectOf = (viewport: HubViewport) => Math.max(viewport.width, 1) / Math.max(viewport.height, 1);

  const quaternionForPose = (pose: HubCameraPose, out: THREE.Quaternion) => {
    ghost.position.set(pose.position[0], pose.position[1], pose.position[2]);
    ghost.up.set(0, 1, 0);
    ghost.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    out.copy(ghost.quaternion);
    return out;
  };

  const startRotation = (targetHeading: Heading, thenTravel: boolean, viewport: HubViewport) => {
    const target = getRoomPose(targetHeading, getRoomFov(viewport));
    const toQuat = quaternionForPose(target, new THREE.Quaternion());
    const fromQuat = camera.quaternion.clone();
    const angle = fromQuat.angleTo(toQuat);
    const targetPos = new THREE.Vector3(...target.position);
    const atTarget =
      angle < 0.002 && camera.position.distanceToSquared(targetPos) < 1e-6;
    if (atTarget) {
      applyPose(camera, target, aspectOf(viewport));
      if (thenTravel) {
        animation.current = {
          kind: "travel",
          elapsed: 0,
          duration: DURATIONS.travel,
          heading: targetHeading,
          direction: "enter",
        };
      } else {
        animation.current = null;
        onTurnDoneRef.current();
      }
      invalidate();
      return;
    }
    const duration = DURATIONS.rotate * Math.max(0.35, Math.min(1.6, angle / (Math.PI / 2)));
    animation.current = {
      kind: "rotate",
      elapsed: 0,
      duration,
      fromPos: camera.position.clone(),
      toPos: targetPos,
      fromQuat,
      toQuat,
      fromFov: camera.fov,
      toFov: target.fov,
      fromFilm: camera.filmOffset,
      toFilm: target.filmOffset,
      thenTravelTo: thenTravel ? targetHeading : null,
    };
    invalidate();
  };

  const startTravel = (targetHeading: Heading, direction: "enter" | "return") => {
    animation.current = {
      kind: "travel",
      elapsed: 0,
      duration: DURATIONS.travel,
      heading: targetHeading,
      direction,
    };
    invalidate();
  };

  const startNavigate = (destination: "station" | "return", viewport: HubViewport, works: readonly Artwork[]) => {
    const dir = headingDirection(heading);
    const currentAlong = camera.position.x * dir[0] + camera.position.z * dir[2];
    const goal = destination === "return" ? getRoomPose(heading, getRoomFov(viewport))
      : getCorridorPose(heading, works, viewport, undefined, stationRef.current);
    const targetAlong = goal.position[0] * dir[0] + goal.position[2] * dir[2];
    const frame = (pose: HubCameraPose): CameraKeyframe => ({
      position: new THREE.Vector3(...pose.position), quaternion: quaternionForPose(pose, new THREE.Quaternion()),
      fov: pose.fov, film: pose.filmOffset,
    });
    const frames: CameraKeyframe[] = [
      { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov, film: camera.filmOffset },
      frame(getAxialPose(heading, Math.max(0, currentAlong), viewport)),
      frame(getAxialPose(heading, targetAlong, viewport)),
      frame(goal),
    ];
    animation.current = {
      kind: "navigate", elapsed: 0, frames, destination,
      duration: stationTravelDuration(targetAlong - currentAlong),
      departureOffset: frames[0].position.clone().sub(frames[1].position),
      arrivalOffset: frames[3].position.clone().sub(frames[2].position),
    };
    invalidate();
  };

  /* ----- Transiciones solicitadas por el shell ----- */
  useEffect(() => {
    const viewport = sizeRef.current;
    const aspect = aspectOf(viewport);
    const works: Artwork[] = getThemeWorks(doorsRef.current[heading].theme);
    const was = prevPhase.current;
    const cameFromHeading = prevHeading.current;
    const cameFromStation = prevStation.current;
    prevStation.current = station;
    prevPhase.current = phase;
    prevHeading.current = heading;

    if (phase === "intro") {
      animation.current = null;
      applyPose(camera, getIntroPose(0, getRoomFov(viewport)), aspect);
      invalidate();
      return;
    }

    if (phase === "rising") {
      if (reducedMotion) {
        animation.current = null;
        applyPose(camera, getRoomPose(0, getRoomFov(viewport)), aspect);
        onIntroDoneRef.current();
      } else {
        animation.current = { kind: "intro", elapsed: 0 };
        applyPose(camera, getIntroPose(0, getRoomFov(viewport)), aspect);
        invalidate();
      }
      return;
    }

    if (phase === "room") {
      if (was === "room" && cameFromHeading !== heading && !reducedMotion) {
        startRotation(heading, false, viewport);
      } else {
        animation.current = null;
        applyPose(camera, getRoomPose(heading, getRoomFov(viewport)), aspect);
        onTurnDoneRef.current();
        invalidate();
      }
      return;
    }

    if (phase === "entering") {
      if (reducedMotion) {
        animation.current = null;
        applyPose(camera, getCorridorPose(heading, works, viewport), aspect);
        onArriveRef.current();
      } else {
        // Primero completa el giro hasta encarar la puerta (si hace falta) y luego viaja.
        startRotation(heading, true, viewport);
      }
      return;
    }

    if (phase === "corridor") {
      if (was === "corridor" && cameFromStation !== station && !reducedMotion) {
        startNavigate("station", viewport, works);
      } else {
        animation.current = null;
        applyPose(camera, getCorridorPose(heading, works, viewport, undefined, station), aspect);
        onStationSettledRef.current(station);
        invalidate();
      }
      return;
    }

    if (phase === "leaving") {
      if (reducedMotion) {
        animation.current = null;
        applyPose(camera, getRoomPose(heading, getRoomFov(viewport)), aspect);
        onArriveRef.current();
      } else {
        startNavigate("return", viewport, works);
      }
    }
    // startRotation/startTravel leen refs estables; no se incluyen como dependencias.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, heading, invalidate, phase, reducedMotion, station]);

  /* ----- Cambios de tamaño o de contenido (búsqueda/barajado) ----- */
  useEffect(() => {
    const viewport = { width: size.width, height: size.height };
    const aspect = aspectOf(viewport);
    const resized = previousViewport.current.width !== viewport.width || previousViewport.current.height !== viewport.height;
    previousViewport.current = viewport;
    if (resized && animation.current?.kind === "navigate") {
      // Reframe from the live pose; never finish with obsolete desktop/portrait keyframes.
      const works = getThemeWorks(doorsRef.current[heading].theme);
      startNavigate(animation.current.destination, viewport, works);
      return;
    }
    if (phase === "intro") {
      applyPose(camera, getIntroPose(0, getRoomFov(viewport)), aspect);
      invalidate();
    } else if (phase === "corridor" && !animation.current) {
      const works = getThemeWorks(doorsRef.current[heading].theme);
      applyPose(camera, getCorridorPose(heading, works, viewport, undefined, station), aspect);
        onStationSettledRef.current(station);
      invalidate();
    } else if (phase === "room" && !animation.current) {
      applyPose(camera, getRoomPose(heading, getRoomFov(viewport)), aspect);
      invalidate();
    }
  }, [camera, doors, heading, invalidate, phase, station, size.height, size.width]);

  /* ----- Bucle de animación bajo demanda ----- */
  useFrame((state) => {
    const current = animation.current;
    if (!current) return;
    const cam = state.camera as THREE.PerspectiveCamera;
    const viewport = sizeRef.current;
    const aspect = aspectOf(viewport);
    const now = performance.now();
    if (animationClock.current?.current !== current) animationClock.current = { current, started: now };
    current.elapsed = Math.max(0, (now - animationClock.current.started) / 1000);

    if (current.kind === "intro") {
      const t = clamp01(current.elapsed / DURATIONS.intro);
      applyPose(cam, getIntroPose(t, getRoomFov(viewport)), aspect);
      if (t >= 1) {
        animation.current = null;
        onIntroDoneRef.current();
      } else {
        invalidate();
      }
      return;
    }

    if (current.kind === "navigate") {
      const frames = current.frames;
      const t = clamp01(current.elapsed / current.duration);
      if (t >= 1) {
        const works = getThemeWorks(doorsRef.current[heading].theme);
        const final = current.destination === "return" ? getRoomPose(heading, getRoomFov(viewport))
          : getCorridorPose(heading, works, viewport, undefined, stationRef.current);
        applyPose(cam, final, aspect);
        animation.current = null;
        invalidate();
        if (current.destination === "return") onArriveRef.current();
        else onStationSettledRef.current(stationRef.current);
        return;
      }
      const { depart, walk, arrive } = getStationMotion(t);
      const [from, axisFrom, axisTo, goal] = frames;
      cam.position.lerpVectors(axisFrom.position, axisTo.position, walk)
        .addScaledVector(current.departureOffset, 1 - depart)
        .addScaledVector(current.arrivalOffset, arrive);
      turnScratch.slerpQuaternions(from.quaternion, axisFrom.quaternion, depart);
      cam.quaternion.slerpQuaternions(turnScratch, goal.quaternion, arrive);
      cam.fov = axisFrom.fov + (from.fov - axisFrom.fov) * (1 - depart) + (goal.fov - axisTo.fov) * arrive;
      cam.filmOffset = from.film * (1 - depart) + goal.film * arrive;
      cam.aspect=aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); invalidate();
      return;
    }

    if (current.kind === "rotate") {
      const t = clamp01(current.elapsed / current.duration);
      const eased = easeInOutCubic(t);
      cam.position.lerpVectors(current.fromPos, current.toPos, eased);
      cam.quaternion.slerpQuaternions(current.fromQuat, current.toQuat, eased);
      cam.fov = current.fromFov + (current.toFov - current.fromFov) * eased;
      cam.filmOffset = current.fromFilm + (current.toFilm - current.fromFilm) * eased;
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      if (t >= 1) {
        applyPose(cam, getRoomPose(heading, getRoomFov(viewport)), aspect);
        if (current.thenTravelTo !== null) {
          startTravel(current.thenTravelTo, "enter");
        } else {
          animation.current = null;
          onTurnDoneRef.current();
          invalidate();
        }
      } else {
        invalidate();
      }
      return;
    }

    const t = clamp01(current.elapsed / current.duration);
    const works = getThemeWorks(doorsRef.current[current.heading].theme);
    applyPose(cam, getTravelPose(current.heading, works, viewport, t, current.direction), aspect);
    if (t >= 1) {
      animation.current = null;
      onArriveRef.current();
    } else {
      invalidate();
    }
  });

  return null;
}
