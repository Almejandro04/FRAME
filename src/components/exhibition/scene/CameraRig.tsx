"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TERRACOTTA_CAMERA, getStationPose } from "@/data/terracotta";

interface CameraRigProps {
  /** 0 = vestíbulo; 1..4 = obra en su estación. */
  readonly station: number;
  /** Con movimiento reducido la cámara salta sin animación entre estaciones. */
  readonly reducedMotion: boolean;
}

/**
 * Cámara guiada por estaciones. Con `frameloop="demand"` solo se renderiza
 * mientras dura el viaje: al llegar a la pose objetivo deja de pedir frames.
 */
export function CameraRig({ station, reducedMotion }: CameraRigProps) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  const ghost = useMemo(() => new THREE.PerspectiveCamera(), []);
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredQuaternion = useRef(new THREE.Quaternion());
  const desiredFilmOffset = useRef(0);
  const settled = useRef(false);
  const initialized = useRef(false);

  const aspect = size.width / Math.max(size.height, 1);

  useEffect(() => {
    if (aspect <= 0) return;

    const pose = getStationPose(station, aspect, size.width);
    desiredFilmOffset.current = pose.filmOffset;
    desiredPosition.current.set(pose.position[0], pose.position[1], pose.position[2]);

    ghost.position.copy(desiredPosition.current);
    ghost.fov = pose.fov;
    ghost.aspect = aspect;
    ghost.near = camera.near;
    ghost.far = camera.far;
    ghost.up.set(0, 1, 0);
    ghost.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    ghost.updateMatrixWorld();
    desiredQuaternion.current.copy(ghost.quaternion);

    camera.fov = pose.fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    if (!initialized.current || reducedMotion) {
      // Primer encuadre o preferencia de movimiento reducido: corte directo.
      camera.position.copy(desiredPosition.current);
      camera.quaternion.copy(desiredQuaternion.current);
      camera.filmOffset = desiredFilmOffset.current;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      settled.current = true;
      initialized.current = true;
    } else {
      settled.current = false;
    }
    invalidate();
  }, [aspect, camera, ghost, invalidate, reducedMotion, size.width, station]);

  useFrame((_state, delta) => {
    if (settled.current) return;

    if (reducedMotion) {
      camera.position.copy(desiredPosition.current);
      camera.quaternion.copy(desiredQuaternion.current);
      camera.filmOffset = desiredFilmOffset.current;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      settled.current = true;
      return;
    }

    const alpha = 1 - Math.exp(-TERRACOTTA_CAMERA.damping * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosition.current, alpha);
    camera.quaternion.slerp(desiredQuaternion.current, alpha);
    camera.filmOffset = THREE.MathUtils.lerp(camera.filmOffset, desiredFilmOffset.current, alpha);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const arrived =
      camera.position.distanceToSquared(desiredPosition.current) < 1e-6 &&
      camera.quaternion.angleTo(desiredQuaternion.current) < 0.0006 &&
      Math.abs(camera.filmOffset - desiredFilmOffset.current) < 0.001;

    if (arrived) {
      camera.position.copy(desiredPosition.current);
      camera.quaternion.copy(desiredQuaternion.current);
      camera.filmOffset = desiredFilmOffset.current;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      settled.current = true;
    } else {
      invalidate();
    }
  });

  return null;
}
