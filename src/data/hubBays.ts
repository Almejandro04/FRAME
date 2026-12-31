/** Geometry shared by the gallery, camera and tests. 0 = axial overview; 1..n = real works. */
import { HUB_SPACE, corridorPoint, type Vec3 } from "./hubSpace";
import { END_WALL, fitAspect, type WorkPlacement } from "./hubThemes";
import type { Artwork } from "./works";
import { GALLERY_CAPACITY } from "./catalog";

export const BAY_PLAN = {
  pitch: 4.4,
  firstCenter: HUB_SPACE.corridor.start + 5.3,
  maxWorks: GALLERY_CAPACITY,
  tailRibs: 27,
  tailDisplays: 16,
  artCenterY: 2.45,
  wallPlane: HUB_SPACE.corridor.halfWidth - 0.055,
  maxWidth: 1.73,
  maxHeight: 1.35,
  frameBorder: END_WALL.frameBorder,
} as const;
export interface BayPlacement extends WorkPlacement {
  readonly station: number;
  readonly distance: number;
  readonly side: -1 | 1;
}
export function layoutBays(works: readonly Artwork[]): readonly BayPlacement[] {
  return works.slice(0, BAY_PLAN.maxWorks).map((work, index) => {
    const size = fitAspect(work.imageWidth, work.imageHeight, BAY_PLAN.maxWidth, BAY_PLAN.maxHeight);
    return { work, station: index + 1, distance: BAY_PLAN.firstCenter + index * BAY_PLAN.pitch,
      side: index % 2 === 0 ? -1 : 1, x: 0, y: BAY_PLAN.artCenterY, ...size };
  });
}
export function clampStation(station: number, workCount: number): number {
  return Number.isFinite(station) ? Math.max(0, Math.min(Math.trunc(station), Math.min(BAY_PLAN.maxWorks, Math.max(0, workCount)))) : 0;
}
export function bayCenter(heading: number, bay: BayPlacement): Vec3 {
  return corridorPoint(heading, bay.distance, bay.side * BAY_PLAN.wallPlane, bay.y);
}
export function tailDistances(): readonly number[] {
  const last = HUB_SPACE.corridor.ribOffsets.at(-1) ?? 20.7;
  return Array.from({length: BAY_PLAN.tailRibs}, (_, i) => HUB_SPACE.corridor.start + last + (i + 1) * BAY_PLAN.pitch);
}

/** Overview slots in the static SVG: two separated bays per side, never overlapping. */
export function staticBayRect(index: number) {
  const far = Math.floor(index / 2) > 0;
  const scale = far ? 0.72 : 1;
  const width = 154 * scale, height = 150 * scale;
  const nearEdge = far ? 245 : 62;
  return { x: index % 2 === 0 ? nearEdge : 1200 - nearEdge - width,
    y: 310 + (1 - scale) * 120, width, height };
}

/** Continue the existing sequence as visual scenery beyond the last real station.
 * Repeats never enter navigation, the catalog or the real artwork count. */
export function layoutDistantDisplays(works: readonly Artwork[]): readonly BayPlacement[] {
  const real = layoutBays(works);
  if (!real.length) return [];
  return Array.from({length: BAY_PLAN.tailDisplays}, (_, i) => {
    const index = real.length + i;
    const source = real[i % real.length];
    return { ...source, station: 0, distance: BAY_PLAN.firstCenter + index * BAY_PLAN.pitch,
      side: (index % 2 === 0 ? -1 : 1) as -1 | 1 };
  }).filter(bay => bay.distance + BAY_PLAN.pitch / 2 < HUB_SPACE.corridor.end);
}
