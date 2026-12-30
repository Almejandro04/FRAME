"use client";

import { useMemo } from "react";
import type { Artwork } from "@/data/works";
import styles from "./FallbackScene.module.css";

interface FallbackSceneProps {
  /** 0 = vestíbulo; 1..N = obra seleccionada. */
  readonly station: number;
  readonly works: readonly Artwork[];
}

/** Factores de profundidad de los arcos (de lejos a cerca). */
const ARCH_DEPTHS = [0.1, 0.155, 0.225, 0.31, 0.42, 0.56, 0.74, 0.9] as const;

interface ArchFrame {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Interpola la sección de la nave entre el fondo (0) y el plano cercano (1). */
function frameAt(depth: number): ArchFrame {
  const far = { left: 862, right: 1120, top: 332, bottom: 522 };
  const near = { left: -120, right: 1720, top: -90, bottom: 1010 };
  return {
    left: far.left + (near.left - far.left) * depth,
    right: far.right + (near.right - far.right) * depth,
    top: far.top + (near.top - far.top) * depth,
    bottom: far.bottom + (near.bottom - far.bottom) * depth,
  };
}

function archGeometry(depth: number) {
  const frame = frameAt(depth);
  const cx = (frame.left + frame.right) / 2;
  const halfWidth = (frame.right - frame.left) / 2;
  const height = frame.bottom - frame.top;
  const pierBand = halfWidth * 0.3;
  const centerline = halfWidth - pierBand / 2;
  const springY = frame.top + height * 0.445;
  const baseY = frame.bottom;
  const left = cx - centerline;
  const right = cx + centerline;
  const path = `M ${left.toFixed(1)} ${baseY.toFixed(1)} V ${springY.toFixed(1)} A ${centerline.toFixed(1)} ${centerline.toFixed(1)} 0 0 1 ${right.toFixed(1)} ${springY.toFixed(1)} V ${baseY.toFixed(1)}`;
  return { cx, baseY, frame, height, halfWidth, pierBand, path, springY };
}

/**
 * Vista estática de la sala (sin WebGL): corredor de arcos de arcilla rosada
 * dibujado en SVG y, cuando hay una obra activa, su lámina enmarcada a la
 * izquierda conservando proporción y color.
 */
export function FallbackScene({ station, works }: FallbackSceneProps) {
  const arches = useMemo(
    () =>
      ARCH_DEPTHS.map((depth) => ({
        depth,
        ...archGeometry(depth),
      })),
    [],
  );

  const activeWork = station > 0 ? works[station - 1] : undefined;

  return (
    <div className={styles.fallback} data-testid="fallback-scene" aria-hidden="true">
      <svg
        className={station > 0 ? `${styles.corridor} ${styles.receded}` : styles.corridor}
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <linearGradient id="fb-ceiling" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ecd9ce" />
            <stop offset="1" stopColor="#cdb0a3" />
          </linearGradient>
          <linearGradient id="fb-wall-left" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0" stopColor="#a97d71" />
            <stop offset="0.55" stopColor="#c79b8e" />
            <stop offset="1" stopColor="#d5b6a8" />
          </linearGradient>
          <linearGradient id="fb-wall-right" x1="1" y1="0" x2="0" y2="0.15">
            <stop offset="0" stopColor="#b08276" />
            <stop offset="0.55" stopColor="#cba093" />
            <stop offset="1" stopColor="#d8baac" />
          </linearGradient>
          <linearGradient id="fb-floor" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#f1e7db" />
            <stop offset="0.6" stopColor="#e2d2c3" />
            <stop offset="1" stopColor="#d3baac" />
          </linearGradient>
          <radialGradient id="fb-pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffe3c2" stopOpacity="0.85" />
            <stop offset="0.55" stopColor="#ffd3a8" stopOpacity="0.32" />
            <stop offset="1" stopColor="#ffd3a8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fb-niche" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff9f0" />
            <stop offset="0.55" stopColor="#f6e6d5" />
            <stop offset="1" stopColor="#e3c5b2" />
          </linearGradient>
          <radialGradient id="fb-haze" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#f7e8db" stopOpacity="0.75" />
            <stop offset="1" stopColor="#e3cdc0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Cielo de la sala: techo, muros, suelo y muro del fondo. */}
        <rect width="1600" height="900" fill="#d9beb1" />
        <polygon points="0,0 1600,0 1120,332 862,332" fill="url(#fb-ceiling)" />
        <polygon points="0,0 862,332 862,522 0,900" fill="url(#fb-wall-left)" />
        <polygon points="1600,0 1120,332 1120,522 1600,900" fill="url(#fb-wall-right)" />
        <polygon points="0,900 862,522 1120,522 1600,900" fill="url(#fb-floor)" />
        <rect x="862" y="332" width="258" height="190" fill="#c59a8c" />

        {/* Halo lejano y nicho luminoso. */}
        <ellipse cx="992" cy="440" rx="330" ry="250" fill="url(#fb-haze)" />
        <path
          d="M 906 522 V 428 A 86 86 0 0 1 1078 428 V 522 Z"
          fill="url(#fb-niche)"
          stroke="#ead8ca"
          strokeWidth="12"
        />

        {/* Charco de luz de cada crujía. */}
        {arches.map(({ depth, cx, baseY, halfWidth, height }) => (
          <ellipse
            key={`pool-${depth}`}
            cx={cx}
            cy={baseY - height * 0.045}
            rx={halfWidth * 0.82}
            ry={Math.max(8, height * 0.075)}
            fill="url(#fb-pool)"
            opacity={0.5 + depth * 0.25}
          />
        ))}

        {/* Arcos de medio punto: de lejos a cerca, sin solapes coplanares. */}
        {arches.map(({ depth, path, pierBand }) => (
          <g key={`arch-${depth}`} fill="none" strokeLinecap="butt">
            <path d={path} stroke="#c5988b" strokeWidth={Math.max(3, pierBand)} opacity={0.9} />
            <path
              d={path}
              stroke="#efdfd2"
              strokeWidth={Math.max(1.2, pierBand * 0.15)}
              opacity={0.85}
            />
          </g>
        ))}

        {/* Velo cálido general. */}
        <rect width="1600" height="900" fill="url(#fb-haze)" opacity="0.25" />
      </svg>

      {activeWork ? (
        <div className={styles.artwork} key={activeWork.id}>
          <div className={styles.frame}>
            <img
              src={activeWork.image}
              width={activeWork.imageWidth}
              height={activeWork.imageHeight}
              alt=""
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
