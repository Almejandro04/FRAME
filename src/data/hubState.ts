/**
 * Modelo puro compartido por la escena 3D, la vista estática sin WebGL y las
 * pruebas. Garantiza que ambas experiencias ofrezcan las mismas puertas,
 * temas, obras y enlaces.
 */

import {
  HUB_SLOTS,
  headingInfo,
  normalizeHeading,
  type DoorSlot,
  type Heading,
} from "./hubSpace";
import {
  getThemeWorks,
  layoutEndWall,
  type EndWallLayout,
  type HubDoor,
  type HubTheme,
} from "./hubThemes";
import type { Artwork } from "./works";

export type HubRenderMode = "3d" | "static";

/** The programmatically focused corridor heading must still support station shortcuts. */
export function allowsStationShortcut(interactive: boolean, insideControls: boolean, corridorTitle: boolean): boolean {
  return !interactive && (!insideControls || corridorTitle);
}

/** Fases de navegación del atrio: intro → patio ⇄ pasaje. */
export type HubPhase = "intro" | "rising" | "room" | "entering" | "corridor" | "leaving";

/** Only an explicit activation of the entry control starts the opening sequence. */
export function beginIntro(phase: HubPhase, reducedMotion: boolean, webglAvailable: boolean): HubPhase {
  if (phase !== "intro") return phase;
  return reducedMotion || !webglAvailable ? "room" : "rising";
}

export function completeRise(phase: HubPhase): HubPhase {
  return phase === "rising" ? "room" : phase;
}

/** A context loss must finish an interrupted navigation instead of waiting for an unmounted rig. */
export function recoverPhaseAfterContextLoss(phase: HubPhase): HubPhase {
  return phase === "entering" ? "corridor" : phase === "leaving" || phase === "rising" ? "room" : phase;
}

/** Decide el modo de dibujo: sin WebGL se usa la vista estática equivalente. */
export function resolveRenderMode(webglAvailable: boolean, preferStatic = false): HubRenderMode {
  return webglAvailable && !preferStatic ? "3d" : "static";
}

export function slotHeading(slot: DoorSlot | number): Heading {
  return normalizeHeading(slot);
}

/** Nombre visible de una puerta según su tema actual. */
export function doorName(door: HubDoor): string {
  if (door.slot === 0) return "Mi galería";
  if (door.slot === 3) return "Buscar";
  return door.theme.name;
}

export function doorKicker(door: HubDoor): string {
  if (door.slot === 0) return "Norte · Demostración";
  if (door.slot === 1) return "Este · Descubrimiento";
  if (door.slot === 2) return "Sur · Descubrimiento";
  return "Oeste · Búsqueda local";
}

export interface FallbackDoor {
  readonly slot: DoorSlot;
  readonly heading: Heading;
  readonly cardinal: string;
  readonly short: string;
  readonly label: string;
  readonly kicker: string;
  readonly themeName: string;
  readonly themeId: string;
  readonly motif: HubTheme["motif"];
  readonly atmosphere: HubTheme["atmosphere"];
  readonly palette: HubTheme["palette"];
  readonly works: readonly Artwork[];
}

export interface FallbackSceneState {
  readonly mode: "room" | "corridor";
  readonly heading: Heading;
  readonly facingSlot: DoorSlot;
  readonly facingDoor: FallbackDoor;
  readonly facingTheme: HubTheme;
  readonly activeSlot: DoorSlot | null;
  readonly activeDoor: FallbackDoor | null;
  readonly activeTheme: HubTheme | null;
  readonly activeWorks: readonly Artwork[];
  readonly layout: EndWallLayout | null;
  readonly doors: readonly FallbackDoor[];
  readonly controls: {
    readonly canRotateLeft: true;
    readonly canRotateRight: true;
    readonly canEnter: boolean;
    readonly canReturn: boolean;
  };
}

function toFallbackDoor(door: HubDoor): FallbackDoor {
  const info = headingInfo(door.slot);
  return {
    slot: door.slot,
    heading: info.heading,
    cardinal: info.cardinal,
    short: info.short,
    label: doorName(door),
    kicker: doorKicker(door),
    themeName: door.theme.name,
    themeId: door.theme.id,
    motif: door.theme.motif,
    atmosphere: door.theme.atmosphere,
    palette: door.theme.palette,
    works: getThemeWorks(door.theme),
  };
}

/**
 * Estado completo de la vista estática para una orientación y una puerta
 * activa. `activeSlot` solo cuenta si la fase es de pasaje.
 */
export function buildFallbackState(
  doors: readonly HubDoor[],
  facingSlot: DoorSlot | number,
  activeSlot: DoorSlot | number | null,
): FallbackSceneState {
  const facing = slotHeading(facingSlot);
  const fallbackDoors = doors.map(toFallbackDoor);
  const facingDoor = fallbackDoors.find((door) => door.slot === facing) ?? fallbackDoors[0];
  const facingSource = doors.find((door) => door.slot === facing) ?? doors[0];
  const active =
    activeSlot === null ? null : fallbackDoors.find((door) => door.slot === slotHeading(activeSlot)) ?? null;
  const activeSource = active === null ? null : doors.find((door) => door.slot === active.slot) ?? null;
  const activeWorks = active ? active.works : [];

  return {
    mode: active !== null ? "corridor" : "room",
    heading: facing,
    facingSlot: facingDoor.slot,
    facingDoor,
    facingTheme: facingSource.theme,
    activeSlot: active ? active.slot : null,
    activeDoor: active,
    activeTheme: activeSource ? activeSource.theme : null,
    activeWorks,
    layout: active ? layoutEndWall(activeWorks) : null,
    doors: fallbackDoors,
    controls: {
      canRotateLeft: true,
      canRotateRight: true,
      canEnter: active === null,
      canReturn: active !== null,
    },
  };
}

/** Resumen accesible de las puertas para el rail y los anuncios. */
export function describeDoors(doors: readonly HubDoor[]): string {
  return doors
    .map((door) => {
      const info = HUB_SLOTS[door.slot];
      return `${info.doorLabel}: ${doorName(door)} (${info.cardinal})`;
    })
    .join(". ");
}
