/**
 * Datos deterministas del Atrio FRAME (patio central de cuatro puertas).
 *
 * - Solo se usan las cuatro obras locales verificadas de `works.ts`; aquí no
 *   se inventan obras, artistas ni catálogos remotos.
 * - Las dos puertas de descubrimiento se eligen con una semilla determinista a
 *   partir de tres emparejamientos disjuntos: cada visita muestra dos temas
 *   distintos y ninguna obra se repite entre ambas puertas.
 * - La puerta de búsqueda consulta el catálogo local (título, artista, fecha,
 *   medio, categoría y palabras clave en español) y adapta su paleta al
 *   resultado. Sin coincidencias devuelve un tema vacío, nunca obras falsas.
 */

import { WORKS, getWork, type Artwork } from "./works";

/* -------------------------------------------------------------------------- */
/* Paletas, motivos y temas                                                    */
/* -------------------------------------------------------------------------- */

export type HubMotif =
  | "arcos"
  | "ojivas"
  | "celosia"
  | "medallones"
  | "ondas"
  | "velas"
  | "nichos";

export interface HubPalette {
  /** Fondo y bruma del pasaje. */
  readonly haze: string;
  readonly wall: string;
  readonly wallAccent: string;
  readonly trim: string;
  readonly floor: string;
  readonly ceiling: string;
  readonly frame: string;
  readonly frameGold: string;
  readonly glow: string;
  readonly light: string;
  readonly hemiSky: string;
  readonly hemiGround: string;
  /** Degradado de la vista del fondo: [arriba, medio, abajo]. */
  readonly horizon: readonly [string, string, string];
  readonly leaf: string;
  readonly pot: string;
  /** Color de acento para interfaz y vista estática. */
  readonly ui: string;
  readonly uiInk: string;
}

export type HubThemeKind = "demo" | "discovery" | "search";

export interface HubTheme {
  readonly id: string;
  readonly kind: HubThemeKind;
  readonly name: string;
  readonly kicker: string;
  readonly description: string;
  readonly motif: HubMotif;
  readonly palette: HubPalette;
  /** Identificadores de obras de `WORKS`, siempre únicos. */
  readonly workIds: readonly number[];
}

/* -------------------------------------------------------------------------- */
/* Categorías locales de las obras verificadas                                 */
/* -------------------------------------------------------------------------- */

export const WORK_CATEGORIES = {
  436535: {
    primary: "Paisaje",
    keywords: ["paisaje", "cielo", "nubes", "horizonte", "sky", "landscape", "campo", "trigo", "cipreses", "ciprés", "verano", "viento", "naturaleza", "oleo", "óleo"],
  },
  436525: {
    primary: "Flores",
    keywords: ["flores", "ramo", "jarron", "jarrón", "bodegon", "bodegón", "naturaleza muerta", "oleo", "óleo"],
  },
  435882: {
    primary: "Bodegón",
    keywords: ["bodegon", "bodegón", "naturaleza muerta", "manzanas", "frutas", "flores", "primulas", "oleo", "óleo"],
  },
  436529: {
    primary: "Retrato",
    keywords: ["retrato", "figura", "mujer", "arles", "arleña", "arleñesa", "oleo", "óleo"],
  },
} as const satisfies Record<number, { readonly primary: string; readonly keywords: readonly string[] }>;

export const SEARCH_CHIPS: readonly { readonly label: string; readonly query: string }[] = [
  { label: "Paisaje", query: "paisaje" },
  { label: "Flores", query: "flores" },
  { label: "Bodegón", query: "bodegón" },
  { label: "Retrato", query: "retrato" },
  { label: "Van Gogh", query: "van gogh" },
  { label: "Cézanne", query: "cézanne" },
] as const;

/* -------------------------------------------------------------------------- */
/* Temas                                                                       */
/* -------------------------------------------------------------------------- */

const TERRACOTA_PALETTE: HubPalette = {
  haze: "#e6cfc2",
  wall: "#b98b7f",
  wallAccent: "#8d5f52",
  trim: "#ecdccf",
  floor: "#e8ddd1",
  ceiling: "#dcc5b9",
  frame: "#5a4131",
  frameGold: "#c9a26b",
  glow: "#ffe0bd",
  light: "#ffd7b0",
  hemiSky: "#fff1e2",
  hemiGround: "#c39a8c",
  horizon: ["#fff1dc", "#ffd6ae", "#d79b7d"],
  leaf: "#8c9a72",
  pot: "#d9bfa6",
  ui: "#b07a5e",
  uiInk: "#3a241f",
};

const JADE_PALETTE: HubPalette = {
  haze: "#c9ded3",
  wall: "#8fb5a2",
  wallAccent: "#2f6b5f",
  trim: "#eef2e4",
  floor: "#dfe6da",
  ceiling: "#c9ddd1",
  frame: "#355246",
  frameGold: "#cdb46c",
  glow: "#d9f4c6",
  light: "#dff2d2",
  hemiSky: "#f1f8e9",
  hemiGround: "#7d9c88",
  horizon: ["#f2f8dd", "#bfe3ba", "#4f8d7a"],
  leaf: "#5d8f5a",
  pot: "#d7cdb4",
  ui: "#2f6b5f",
  uiInk: "#12261f",
};

const DUSK_PALETTE: HubPalette = {
  haze: "#5b5285",
  wall: "#7d75a8",
  wallAccent: "#3b3466",
  trim: "#e8dcef",
  floor: "#cdc4da",
  ceiling: "#aba1cb",
  frame: "#3f2f59",
  frameGold: "#e3b97d",
  glow: "#ffcfc0",
  light: "#ffd3c2",
  hemiSky: "#e6d9f4",
  hemiGround: "#6a5a8f",
  horizon: ["#ffd0a6", "#d98fa9", "#3b3466"],
  leaf: "#7a8f86",
  pot: "#d8cbe0",
  ui: "#8e7cc0",
  uiInk: "#1e1736",
};

const AMBER_PALETTE: HubPalette = {
  haze: "#ecd2ae",
  wall: "#d6a16f",
  wallAccent: "#9a5636",
  trim: "#f7e7cc",
  floor: "#ecd9bd",
  ceiling: "#e7c9a4",
  frame: "#5f3a20",
  frameGold: "#e5b35d",
  glow: "#ffe4ab",
  light: "#ffd79c",
  hemiSky: "#fff3dc",
  hemiGround: "#b88257",
  horizon: ["#fff2c8", "#ffc27a", "#c2703f"],
  leaf: "#969a5e",
  pot: "#e0bf95",
  ui: "#b5763f",
  uiInk: "#3a200d",
};

const AZURE_PALETTE: HubPalette = {
  haze: "#bfd6e4",
  wall: "#93b5cc",
  wallAccent: "#39688b",
  trim: "#eef5f7",
  floor: "#d6e4ea",
  ceiling: "#bcd5e4",
  frame: "#27435c",
  frameGold: "#dcc28c",
  glow: "#d5eeff",
  light: "#d9edff",
  hemiSky: "#f0f9ff",
  hemiGround: "#7d9cb3",
  horizon: ["#eef9ff", "#9bcbe4", "#3c6f97"],
  leaf: "#6a9a92",
  pot: "#d3e0e6",
  ui: "#39688b",
  uiInk: "#0f2434",
};

const SAFFRON_PALETTE: HubPalette = {
  haze: "#ddd2ab",
  wall: "#c9b987",
  wallAccent: "#767245",
  trim: "#f5eed5",
  floor: "#e8dfc3",
  ceiling: "#ded2ad",
  frame: "#544526",
  frameGold: "#d9b566",
  glow: "#fff0c2",
  light: "#ffe8b6",
  hemiSky: "#fbf6e2",
  hemiGround: "#a39a6d",
  horizon: ["#fff6d6", "#ecd28d", "#8f8a55"],
  leaf: "#7f8a54",
  pot: "#dccfae",
  ui: "#8a7d43",
  uiInk: "#2c2611",
};

const ROSE_PALETTE: HubPalette = {
  haze: "#e6cfca",
  wall: "#c99b97",
  wallAccent: "#7a4550",
  trim: "#f6e7e1",
  floor: "#e9dad4",
  ceiling: "#dcc0ba",
  frame: "#4a2c33",
  frameGold: "#d8b075",
  glow: "#ffe1d6",
  light: "#ffd6c9",
  hemiSky: "#fff2ee",
  hemiGround: "#a67c7c",
  horizon: ["#fff1e6", "#f2c0b4", "#8a5560"],
  leaf: "#7f9877",
  pot: "#dcc4bc",
  ui: "#8a5560",
  uiInk: "#30171d",
};

const MIST_PALETTE: HubPalette = {
  haze: "#cfdbe4",
  wall: "#a9bccb",
  wallAccent: "#44617c",
  trim: "#eff4f7",
  floor: "#dbe4ea",
  ceiling: "#c4d4e0",
  frame: "#31465b",
  frameGold: "#d3be93",
  glow: "#e3f1ff",
  light: "#e1eefc",
  hemiSky: "#f5faff",
  hemiGround: "#8ba0b2",
  horizon: ["#f3f8fc", "#b9cfdf", "#5f7d96"],
  leaf: "#7c9b98",
  pot: "#d5dfe5",
  ui: "#44617c",
  uiInk: "#152430",
};

/** Puerta 0 · Mi galería: la muestra Terracota original como demostración. */
export const TERRACOTA_DEMO_THEME: HubTheme = {
  id: "terracota-demo",
  kind: "demo",
  name: "Mi galería",
  kicker: "Galería de demostración · Terracota / 001",
  description:
    "La sala Terracota original, montada aquí como muestra local de ejemplo. Cuatro pinturas del Metropolitan Museum of Art en dominio público. Es una demostración: no hay cuenta ni se guardan cambios.",
  motif: "arcos",
  palette: TERRACOTA_PALETTE,
  workIds: WORKS.map((work) => work.id),
};

export const DISCOVERY_THEMES: readonly HubTheme[] = [
  {
    id: "jardin-jade",
    kind: "discovery",
    name: "Jardín de jade",
    kicker: "Descubrimiento · Jade botánico",
    description:
      "Dos maneras de mirar lo que crece: el trigo mecido por el viento y un ramo que se niega a marchitarse.",
    motif: "celosia",
    palette: JADE_PALETTE,
    workIds: [436535, 436525],
  },
  {
    id: "hora-violeta",
    kind: "discovery",
    name: "Hora violeta",
    kicker: "Descubrimiento · Crepúsculo celeste",
    description:
      "Una mesa quieta y un rostro que sostiene la mirada cuando la tarde se vuelve violeta.",
    motif: "ojivas",
    palette: DUSK_PALETTE,
    workIds: [435882, 436529],
  },
  {
    id: "mesa-verano",
    kind: "discovery",
    name: "Mesa de verano",
    kicker: "Descubrimiento · Ámbar y trigo",
    description: "El campo entra en casa: espigas, manzanas y una luz larga de sobremesa.",
    motif: "medallones",
    palette: AMBER_PALETTE,
    workIds: [436535, 435882],
  },
  {
    id: "rio-porcelana",
    kind: "discovery",
    name: "Río de porcelana",
    kicker: "Descubrimiento · Azul brumoso",
    description:
      "Flores y retrato en una sala de porcelana fría, como un reflejo sereno junto al agua.",
    motif: "ondas",
    palette: AZURE_PALETTE,
    workIds: [436525, 436529],
  },
  {
    id: "viento-sur",
    kind: "discovery",
    name: "Viento del sur",
    kicker: "Descubrimiento · Oro y salvia",
    description: "Un ciprés, un rostro y el aire detenido de un mediodía de septiembre.",
    motif: "velas",
    palette: SAFFRON_PALETTE,
    workIds: [436535, 436529],
  },
  {
    id: "naturalezas",
    kind: "discovery",
    name: "Naturalezas",
    kicker: "Descubrimiento · Rosa y estaño",
    description: "Ramos y frutas sobre mesas de piedra: la vida breve convertida en materia.",
    motif: "nichos",
    palette: ROSE_PALETTE,
    workIds: [436525, 435882],
  },
] as const;

/** Tres emparejamientos disjuntos: cada uno reparte las cuatro obras en dos pares. */
export const DISCOVERY_MATCHINGS: readonly (readonly [string, string])[] = [
  ["jardin-jade", "hora-violeta"],
  ["mesa-verano", "rio-porcelana"],
  ["viento-sur", "naturalezas"],
] as const;

/** Paletas de búsqueda según el conjunto de resultados. */
export const SEARCH_THEMES = {
  cielo: {
    name: "Cielo suspendido",
    description: "Una galería de piedra blanca y luz azul, como un mirador suspendido sobre las nubes.",
    motif: "arcos" as HubMotif,
    palette: AZURE_PALETTE,
  },
  paisaje: {
    name: "Horizonte abierto",
    description: "La búsqueda se vuelve campo: espigas, cielo y profundidad de paisaje.",
    motif: "arcos" as HubMotif,
    palette: SAFFRON_PALETTE,
  },
  flores: {
    name: "Jardín de porcelana",
    description: "La búsqueda florece en una sala de jade y pétalos serenos.",
    motif: "celosia" as HubMotif,
    palette: JADE_PALETTE,
  },
  bodegon: {
    name: "Mesa de ámbar",
    description: "La búsqueda se sirve en una mesa cálida de frutas y luz de tarde.",
    motif: "medallones" as HubMotif,
    palette: AMBER_PALETTE,
  },
  retrato: {
    name: "Hora violeta",
    description: "La búsqueda adopta la luz del crepúsculo y el gesto de un rostro.",
    motif: "ojivas" as HubMotif,
    palette: DUSK_PALETTE,
  },
  mixto: {
    name: "Caleidoscopio azul",
    description: "Varias miradas conviven en una galería de bruma azul y piedra clara.",
    motif: "ondas" as HubMotif,
    palette: MIST_PALETTE,
  },
  vacio: {
    name: "Niebla de búsqueda",
    description:
      "Ninguna obra del catálogo local coincide con esa búsqueda. El pasaje queda en silencio, listo para otra palabra.",
    motif: "ondas" as HubMotif,
    palette: MIST_PALETTE,
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Generador determinista y descubrimiento                                     */
/* -------------------------------------------------------------------------- */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DiscoveryPair {
  /** Semilla utilizada (entera sin signo de 32 bits). */
  readonly seed: number;
  /** Índice del emparejamiento disjunto elegido (0..2). */
  readonly matching: number;
  /** Tema de la puerta Este (slot 1). */
  readonly east: HubTheme;
  /** Tema de la puerta Sur (slot 2). */
  readonly south: HubTheme;
}

function themeById(id: string): HubTheme {
  const theme = DISCOVERY_THEMES.find((item) => item.id === id);
  if (!theme) throw new Error(`Tema de descubrimiento desconocido: ${id}`);
  return theme;
}

/** Emparejamiento (0..2) que produce una semilla. Determinista. */
export function matchingForSeed(seed: number): number {
  const random = mulberry32((Math.trunc(seed) ^ 0x9e3779b9) >>> 0);
  return Math.floor(random() * DISCOVERY_MATCHINGS.length) % DISCOVERY_MATCHINGS.length;
}

/** Elige dos temas de descubrimiento distintos y sin obras repetidas. */
export function selectDiscoveryPair(seed: number): DiscoveryPair {
  const normalized = Math.trunc(seed) >>> 0;
  const matching = matchingForSeed(normalized);
  const [firstId, secondId] = DISCOVERY_MATCHINGS[matching];
  const random = mulberry32((normalized ^ 0x85ebca6b) >>> 0);
  const swap = random() > 0.5;
  return {
    seed: normalized,
    matching,
    east: themeById(swap ? secondId : firstId),
    south: themeById(swap ? firstId : secondId),
  };
}

/** Semilla siguiente (determinista) que cambia el emparejamiento y, con él, ambos temas. */
export function nextDiscoverySeed(seed: number): number {
  const current = matchingForSeed(seed);
  let candidate = (Math.trunc(seed) + 1) >>> 0;
  for (let i = 0; i < 64; i += 1) {
    if (matchingForSeed(candidate) !== current) return candidate;
    candidate = (candidate + 1) >>> 0;
  }
  return candidate;
}

/* -------------------------------------------------------------------------- */
/* Búsqueda en el catálogo local                                               */
/* -------------------------------------------------------------------------- */

/** Minúsculas, sin diacríticos y con espacios normalizados. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function searchableText(work: Artwork): string {
  const extra = WORK_CATEGORIES[work.id as keyof typeof WORK_CATEGORIES];
  return normalizeText(
    [
      work.title,
      work.artist,
      work.date,
      work.medium,
      work.accessionNumber,
      extra?.primary ?? "",
      ...(extra?.keywords ?? []),
    ].join(" "),
  );
}

export interface SearchResult {
  readonly query: string;
  readonly tokens: readonly string[];
  readonly works: readonly Artwork[];
}

/** Busca en las cuatro obras locales. Todos los términos deben coincidir (AND). */
export function searchWorks(rawQuery: string): SearchResult {
  const query = rawQuery.trim();
  const tokens = normalizeText(query).split(" ").filter(Boolean);
  if (tokens.length === 0) {
    return { query, tokens, works: query.length === 0 ? [...WORKS] : [] };
  }
  const works = WORKS.filter((work) => {
    const haystack = searchableText(work);
    return tokens.every((token) => haystack.includes(token));
  });
  return { query, tokens, works };
}

function primaryCategories(works: readonly Artwork[]): string[] {
  const categories = new Set<string>();
  for (const work of works) {
    const extra = WORK_CATEGORIES[work.id as keyof typeof WORK_CATEGORIES];
    if (extra) categories.add(extra.primary);
  }
  return [...categories];
}

/** Tema del pasaje de búsqueda: paleta y motivo derivados de los resultados reales. */
export function buildSearchTheme(rawQuery: string, works: readonly Artwork[]): HubTheme {
  const clean = rawQuery.trim();
  let preset: (typeof SEARCH_THEMES)[keyof typeof SEARCH_THEMES];
  if (works.length === 0) {
    preset = SEARCH_THEMES.vacio;
  } else {
    const normalized = normalizeText(clean);
    const categories = primaryCategories(works);
    if (/^(cielo|nubes|sky)$/.test(normalized)) preset = SEARCH_THEMES.cielo;
    else if (/^(paisaje|horizonte|landscape)$/.test(normalized)) preset = SEARCH_THEMES.paisaje;
    else if (normalized === "flores") preset = SEARCH_THEMES.flores;
    else if (/^(bodegon|naturaleza muerta)$/.test(normalized)) preset = SEARCH_THEMES.bodegon;
    else if (normalized === "retrato") preset = SEARCH_THEMES.retrato;
    else if (categories.length === 1) {
      const only = categories[0];
      if (only === "Paisaje") preset = SEARCH_THEMES.paisaje;
      else if (only === "Flores") preset = SEARCH_THEMES.flores;
      else if (only === "Bodegón") preset = SEARCH_THEMES.bodegon;
      else if (only === "Retrato") preset = SEARCH_THEMES.retrato;
      else preset = SEARCH_THEMES.mixto;
    } else {
      preset = SEARCH_THEMES.mixto;
    }
  }

  const label = clean ? `«${clean}»` : "todo el catálogo local";
  return {
    id: `buscar-${normalizeText(clean).replace(/ /g, "-") || "todo"}-${works.length}`,
    kind: "search",
    name: works.length === 0 ? "Sin resultados" : preset.name,
    kicker:
      works.length === 0
        ? `Búsqueda local · ${label}`
        : `Búsqueda local · ${preset.name}`,
    description:
      works.length === 0
        ? `Ninguna de las ${WORKS.length} obras verificadas del catálogo local coincide con ${label}. Prueba con un artista, una categoría o una palabra más breve.`
        : preset.description,
    motif: preset.motif,
    palette: preset.palette,
    workIds: works.map((work) => work.id),
  };
}

/* -------------------------------------------------------------------------- */
/* Las cuatro puertas lógicas                                                  */
/* -------------------------------------------------------------------------- */

export const DOOR_COUNT = 4;

/** Orden fijo de las puertas: 0 Mi galería, 1 y 2 descubrimiento, 3 Buscar. */
export interface HubDoor {
  readonly slot: 0 | 1 | 2 | 3;
  readonly theme: HubTheme;
}

export function buildHubDoors(discoverySeed: number, searchQuery = ""): readonly HubDoor[] {
  const pair = selectDiscoveryPair(discoverySeed);
  const search = searchWorks(searchQuery);
  return [
    { slot: 0, theme: TERRACOTA_DEMO_THEME },
    { slot: 1, theme: pair.east },
    { slot: 2, theme: pair.south },
    { slot: 3, theme: buildSearchTheme(searchQuery, search.works) },
  ] as const;
}

/** Obras de un tema, en el orden en que aparecen; nunca duplica identificadores. */
export function getThemeWorks(theme: HubTheme): Artwork[] {
  const seen = new Set<number>();
  const works: Artwork[] = [];
  for (const id of theme.workIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    works.push(getWork(id));
  }
  return works;
}

/* -------------------------------------------------------------------------- */
/* Composición de la pared del fondo (proporción preservada)                  */
/* -------------------------------------------------------------------------- */

export const END_WALL = {
  centerY: 2.95,
  frameBorder: 0.075,
  topLimit: 4.78,
  bottomLimit: 1.12,
} as const;

export interface WorkPlacement {
  readonly work: Artwork;
  /** Centro horizontal en coordenadas locales del pasaje (0 = eje). */
  readonly x: number;
  readonly y: number;
  /** Tamaño del lienzo (sin marco), con la proporción original intacta. */
  readonly width: number;
  readonly height: number;
}

export interface EndWallLayout {
  readonly placements: readonly WorkPlacement[];
  /** Bounding box del conjunto, incluido el marco. */
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly width: number;
  readonly height: number;
}

export interface FitSize {
  readonly width: number;
  readonly height: number;
  readonly aspect: number;
}

/** Encaja una imagen en una caja sin deformarla (siempre conserva su proporción). */
export function fitAspect(imageWidth: number, imageHeight: number, maxWidth: number, maxHeight: number): FitSize {
  const aspect = imageWidth / imageHeight;
  let width = maxWidth;
  let height = width / aspect;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspect;
  }
  return { width, height, aspect };
}

/** Celdas máximas de lienzo (sin marco) según el número de obras. */
const END_WALL_CELLS: readonly { readonly maxWidth: number; readonly maxHeight: number; readonly x: number; readonly y: number }[][] = [
  [],
  [{ maxWidth: 2.5, maxHeight: 2.7, x: 0, y: END_WALL.centerY }],
  [
    { maxWidth: 1.6, maxHeight: 2.45, x: -0.93, y: END_WALL.centerY },
    { maxWidth: 1.6, maxHeight: 2.45, x: 0.93, y: END_WALL.centerY },
  ],
  [
    { maxWidth: 1.03, maxHeight: 2.15, x: -1.2, y: END_WALL.centerY },
    { maxWidth: 1.03, maxHeight: 2.15, x: 0, y: END_WALL.centerY },
    { maxWidth: 1.03, maxHeight: 2.15, x: 1.2, y: END_WALL.centerY },
  ],
  [
    { maxWidth: 1.52, maxHeight: 1.34, x: -0.87, y: 3.71 },
    { maxWidth: 1.52, maxHeight: 1.34, x: 0.87, y: 3.71 },
    { maxWidth: 1.52, maxHeight: 1.34, x: -0.87, y: 2.19 },
    { maxWidth: 1.52, maxHeight: 1.34, x: 0.87, y: 2.19 },
  ],
] as const;

/**
 * Coloca hasta cuatro obras en la pared del fondo del pasaje. Cada lienzo
 * conserva la proporción intrínseca de su asset; las celdas nunca se solapan.
 */
export function layoutEndWall(works: readonly Artwork[]): EndWallLayout {
  const count = Math.min(works.length, 4);
  const cells = END_WALL_CELLS[count];
  const placements: WorkPlacement[] = [];

  for (let index = 0; index < count; index += 1) {
    const work = works[index];
    const cell = cells[index];
    const size = fitAspect(work.imageWidth, work.imageHeight, cell.maxWidth, cell.maxHeight);
    placements.push({ work, x: cell.x, y: cell.y, width: size.width, height: size.height });
  }

  if (placements.length === 0) {
    return { placements, minX: -0.6, maxX: 0.6, minY: END_WALL.centerY - 0.6, maxY: END_WALL.centerY + 0.6, width: 1.2, height: 1.2 };
  }

  const border = END_WALL.frameBorder;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const item of placements) {
    minX = Math.min(minX, item.x - item.width / 2 - border);
    maxX = Math.max(maxX, item.x + item.width / 2 + border);
    minY = Math.min(minY, item.y - item.height / 2 - border);
    maxY = Math.max(maxY, item.y + item.height / 2 + border);
  }
  return { placements, minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}
