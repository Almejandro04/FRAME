/**
 * Datos deterministas del Atrio FRAME (patio central de cuatro puertas).
 *
 * - Las obras son verificadas Open Access, locales para descubrimiento y locales/remotas para búsqueda.
 * - Las dos puertas de descubrimiento se eligen con una semilla determinista a
 *   partir de tres emparejamientos disjuntos: cada visita muestra dos temas
 *   distintos y ninguna obra se repite entre ambas puertas.
 * - La puerta de búsqueda consulta el catálogo local (título, artista, fecha,
 *   medio, categoría y palabras clave en español) y adapta su paleta al
 *   resultado. Sin coincidencias devuelve un tema vacío, nunca obras falsas.
 */

import { WORKS, type Artwork } from "./works";
import { CATALOG_WORKS, CURATED_THEMES, GALLERY_CAPACITY, getCatalogWork, searchCatalog, uniqueWorks } from "./catalog";
import { derivePersonalPalette, personalIdentityHash } from "./personalPalette";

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

export type DreamcoreAtmosphere = "poolrooms" | "blue-garden" | "golden-field" | "violet-field" | "prism-night" | "cloud-room";

export interface HubTheme {
  readonly id: string;
  readonly kind: HubThemeKind;
  readonly name: string;
  readonly kicker: string;
  readonly description: string;
  readonly motif: HubMotif;
  readonly atmosphere?: DreamcoreAtmosphere;
  readonly palette: HubPalette;
  /** Identificadores de obras de `WORKS`, siempre únicos. */
  readonly workIds: readonly number[];
  readonly resolvedWorks?: readonly Artwork[];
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

const POOLROOM_PALETTE: HubPalette = {
  haze: "#aac7c6", wall: "#e6c1cd", wallAccent: "#a8bfc5", trim: "#f3dce7",
  floor: "#87c8cd", ceiling: "#e3cadb", frame: "#eae8e3", frameGold: "#a8b7b9",
  glow: "#ffe8f1", light: "#f7d8ea", hemiSky: "#ecf7ff", hemiGround: "#64a8b3",
  horizon: ["#94c5d2", "#70b6c3", "#245e75"], leaf: "#648e82", pot: "#d0e1e2",
  ui: "#8c4e71", uiInk: "#301d2e",
};
const BLUE_GARDEN_PALETTE: HubPalette = {
  haze: "#235869", wall: "#345c70", wallAccent: "#396a68", trim: "#8fc5c9",
  floor: "#365f59", ceiling: "#244558", frame: "#e1e4d9", frameGold: "#88a7ad",
  glow: "#a4edf5", light: "#99d9ef", hemiSky: "#d7f3ff", hemiGround: "#28534c",
  horizon: ["#a2f0f3", "#589eac", "#1d4b60"], leaf: "#418a74", pot: "#306475",
  ui: "#246077", uiInk: "#112d39",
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

const LAVENDER_FIELD_PALETTE: HubPalette = {
  ...DUSK_PALETTE, haze:"#484574", wall:"#514a88", wallAccent:"#4a467a", trim:"#9e8cd3",
  floor:"#6c648f", ceiling:"#484271", frame:"#eae4f4", frameGold:"#a7a4d6",
  glow:"#f4edff", light:"#b4a3f7", hemiSky:"#dfd4ff", hemiGround:"#53487f",
  horizon:["#d6c3ff","#8c76c7","#3e396b"], leaf:"#806bb7", ui:"#7054a0",
};
const PRISM_PALETTE: HubPalette = {
  ...AZURE_PALETTE, haze:"#333e64", wall:"#526184", wallAccent:"#313f61", trim:"#bcc9e7",
  floor:"#7582a4", ceiling:"#343b59", frame:"#e6e6f5", frameGold:"#bfcde3",
  glow:"#dcf9ff", light:"#c0cafa", hemiSky:"#d1e8ff", hemiGround:"#4c4772",
  horizon:["#e1a9dc","#9ae7e9","#314064"], ui:"#514e93",
};
const CLOUD_PALETTE: HubPalette = {
  ...ROSE_PALETTE, haze:"#c8d7ee", wall:"#e6b3cb", wallAccent:"#d0a0ba", trim:"#f6e5eb",
  floor:"#dce7f7", ceiling:"#a0c4e6", frame:"#f7e8ec", frameGold:"#c8a8c4",
  glow:"#fff5fd", light:"#e0eeff", hemiSky:"#f5f4ff", hemiGround:"#b1c3e3",
  horizon:["#88bde7","#cde9ff","#e2e8f8"], ui:"#a25b89",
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

/** Identidad estable de la galería personal local (sin cuenta todavía). */
export const PERSONAL_GALLERY_IDENTITY = "frame-local";

/** Reusable theme constructor for the studio and Mi galería; verified catalog only. */
export function buildPersonalTheme(galleryIdentity: string, orderedIds: readonly number[]): HubTheme {
  const ids = [...new Set(orderedIds)].filter(id => Boolean(getCatalogWork(id)));
  const hash = personalIdentityHash(ids, galleryIdentity);
  const motifs: readonly HubMotif[] = ["arcos","nichos","ondas"];
  return { id: `personal-${hash}`, kind: "demo", name: "Mi galería",
    kicker: ids.length ? "Galería personal · Borrador local" : "Galería personal · Galería en blanco",
    description: ids.length
      ? "Un lienzo en blanco que aprende el color de cada obra. Un lugar que empieza a tomar la forma de tu mirada."
      : "Un pasillo en blanco, de arquitectura neutra, a la espera de tu primera obra.",
    motif: ids.length ? motifs[hash%motifs.length] : "arcos", palette: derivePersonalPalette(ids, galleryIdentity), workIds: ids };
}
/** Sin borrador guardado: arquitectura neutra y ninguna obra. */
export const EMPTY_PERSONAL_THEME = buildPersonalTheme(PERSONAL_GALLERY_IDENTITY, []);
/** @deprecated Conservado solo como referencia histórica; Mi galería usa el borrador local. */
export const TERRACOTA_DEMO_THEME = buildPersonalTheme("frame-demo", [...WORKS.map(work=>work.id), ...Object.values(CURATED_THEMES).map(ids=>ids[0])]);

export const DISCOVERY_THEMES: readonly HubTheme[] = [
  {
    id: "jardin-jade",
    kind: "discovery",
    name: "Jardín azul",
    kicker: "Descubrimiento de hoy · Jardín botánico",
    description:
      "La luz azul se posa en las hojas. Entre ventanas y flores, el jardín se prolonga como un paisaje que aún respira.",
    motif: "celosia",
    atmosphere: "blue-garden",
    palette: BLUE_GARDEN_PALETTE,
    workIds: CURATED_THEMES["blue-garden"],
  },
  {
    id: "hora-violeta",
    kind: "discovery",
    name: "Poolrooms",
    kicker: "Descubrimiento de hoy · Reflejos de porcelana",
    description:
      "El agua guarda la memoria de la luz. Sobre la porcelana y los azulejos rosados, los reflejos de otros ríos parecen alcanzar el pasillo.",
    motif: "arcos",
    atmosphere: "poolrooms",
    palette: POOLROOM_PALETTE,
    workIds: CURATED_THEMES["poolrooms"],
  },
  {
    id: "mesa-verano",
    kind: "discovery",
    name: "Sol dorado",
    kicker: "Descubrimiento · Ámbar y trigo",
    description: "La tarde se demora entre columnas de piedra y espigas doradas. Al fondo, el campo parece no tener orillas.",
    motif: "arcos",
    atmosphere: "golden-field",
    palette: AMBER_PALETTE,
    workIds: CURATED_THEMES["golden-field"],
  },
  {
    id: "rio-porcelana",
    kind: "discovery",
    name: "Prisma nocturno",
    kicker: "Descubrimiento · Luz cromática",
    description:
      "La noche se quiebra en cristales de color. Bajo un cielo de estrellas, cada pintura conserva un pequeño resplandor.",
    motif: "arcos",
    atmosphere: "prism-night",
    palette: PRISM_PALETTE,
    workIds: CURATED_THEMES["prism-night"],
  },
  {
    id: "viento-sur",
    kind: "discovery",
    name: "Jardín de sueños",
    kicker: "Descubrimiento · Lavanda y cielo nocturno",
    description: "La luna tiñe de violeta una pradera sin tiempo. Cada umbral luminoso parece abrirse a un sueño que todavía no termina.",
    motif: "ojivas",
    atmosphere: "violet-field",
    palette: LAVENDER_FIELD_PALETTE,
    workIds: CURATED_THEMES["violet-field"],
  },
  {
    id: "naturalezas",
    kind: "discovery",
    name: "Entre nubes",
    kicker: "Descubrimiento · Cielo y rosa pastel",
    description: "Una sala que parece suspendida fuera del tiempo. El rosa de los bancos se diluye entre ventanas de cielo azul y nubes lejanas.",
    motif: "celosia",
    atmosphere: "cloud-room",
    palette: CLOUD_PALETTE,
    workIds: CURATED_THEMES["cloud-room"],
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
    description: "El cielo entra por las ventanas y se queda a vivir entre las obras. Cada horizonte invita a mirar un poco más lejos.",
    motif: "celosia" as HubMotif,
    atmosphere: "blue-garden" as const,
    palette: AZURE_PALETTE,
  },
  paisaje: {
    name: "Horizonte abierto",
    description: "Un horizonte que se abre ante tu mirada, entre paisajes y jardines que la pintura conserva.",
    motif: "celosia" as HubMotif,
    atmosphere: "blue-garden" as const,
    palette: BLUE_GARDEN_PALETTE,
  },
  flores: {
    name: "Jardín azul",
    description: "Entre pétalos y luz azul, el silencio adquiere la forma de un jardín.",
    motif: "celosia" as HubMotif,
    atmosphere: "blue-garden" as const,
    palette: BLUE_GARDEN_PALETTE,
  },
  bodegon: {
    name: "Mesa de ámbar",
    description: "La fruta, la mesa y la luz de la tarde guardan la quietud de las cosas pequeñas.",
    motif: "medallones" as HubMotif,
    palette: AMBER_PALETTE,
  },
  retrato: {
    name: "Hora violeta",
    description: "El crepúsculo guarda los gestos de otros rostros. Cada mirada parece contar una historia en silencio.",
    motif: "ojivas" as HubMotif,
    palette: DUSK_PALETTE,
  },
  mixto: {
    name: "Caleidoscopio azul",
    description: "Distintas miradas se cruzan entre la bruma azul y la piedra clara; ninguna ve el mundo exactamente igual.",
    motif: "ondas" as HubMotif,
    palette: MIST_PALETTE,
  },
  vacio: {
    name: "Niebla de búsqueda",
    description:
      "El pasaje descansa en silencio, a la espera de una nueva palabra.",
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

/** Demo chooses the matching containing the requested theme and puts it at East. */
export function demoSeedForTheme(id: string): number | null {
  if (!DISCOVERY_THEMES.some(theme=>theme.id===id)) return null;
  for(let seed=0;seed<256;seed++) if(selectDiscoveryPair(seed).east.id===id)return seed;
  throw new Error("No se encontró el pasaje de demostración");
}

/** Local calendar day, independent of UTC offset and intra-day time. */
export function calendarDay(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}
/** Rotate through disjoint pairings without repeating the previous day; randomize orientation by date. */
export function dailyDiscoverySeed(date: Date): number {
  const day = calendarDay(date);
  // Date-keyed anchors on alternate days. The intervening day chooses among pairs
  // that differ from both neighbors, so random selection cannot repeat back to back.
  const relative = day - Math.floor(Date.UTC(2026,11,30)/86_400_000);
  const size = DISCOVERY_MATCHINGS.length;
  const anchor = (offset:number) => Math.floor(mulberry32(Math.floor(offset/2)>>>0)()*size);
  let target: number;
  if (relative % 2 === 0) target = anchor(relative);
  else {
    const forbidden = new Set([anchor(relative-1),anchor(relative+1)]);
    const options = Array.from({length:size},(_,i)=>i).filter(i=>!forbidden.has(i));
    target = options[Math.floor(mulberry32((day ^ 0x713ecb)>>>0)()*options.length)];
  }
  let seed = Math.floor(mulberry32(day >>> 0)() * 0x100000000) >>> 0;
  for (let attempt = 0; attempt < 4096; attempt++, seed = (seed + 1) >>> 0) {
    if (matchingForSeed(seed) === target) return seed;
  }
  throw new Error("No se encontró una semilla diaria válida");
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

export interface SearchResult {
  readonly query: string;
  readonly tokens: readonly string[];
  readonly works: readonly Artwork[];
}

/** Busca en el catálogo verificado local; todos los términos deben coincidir. */
export function searchWorks(rawQuery: string): SearchResult {
  const query = rawQuery.trim();
  const tokens = normalizeText(query).split(" ").filter(Boolean);
  if (tokens.length === 0) {
    return { query, tokens, works: query.length === 0 ? [...CATALOG_WORKS] : [] };
  }
  const works = searchCatalog(query);
  return { query, tokens, works };
}

function primaryCategories(works: readonly Artwork[]): string[] {
  const categories = new Set<string>();
  for (const work of works) {
    const extra = WORK_CATEGORIES[work.id as keyof typeof WORK_CATEGORIES];
    if (work.category) categories.add(work.category); else if (extra) categories.add(extra.primary);
  }
  return [...categories];
}

/** Tema del pasaje de búsqueda: paleta y motivo derivados de los resultados reales. */
export function buildSearchTheme(rawQuery: string, works: readonly Artwork[]): HubTheme {
  const clean = rawQuery.trim();
  works = uniqueWorks(works).slice(0, GALLERY_CAPACITY);
  let preset: (typeof SEARCH_THEMES)[keyof typeof SEARCH_THEMES];
  if (works.length === 0) {
    preset = SEARCH_THEMES.vacio;
  } else {
    const normalized = normalizeText(clean);
    const categories = primaryCategories(works);
    if (/^(cielo|nubes|sky)$/.test(normalized)) preset = SEARCH_THEMES.cielo;
    else if (/^(paisaje|horizonte|landscape)$/.test(normalized)) preset = SEARCH_THEMES.paisaje;
    else if (/^(flores|jardin|garden|flowers)$/.test(normalized)) preset = SEARCH_THEMES.flores;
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

  const label = clean ? `«${clean}»` : "todo el catálogo verificado";
  return {
    id: `buscar-${normalizeText(clean).replace(/ /g, "-") || "todo"}-${works.length}`,
    kind: "search",
    name: works.length === 0 ? "Sin resultados" : preset.name,
    kicker:
      works.length === 0
        ? `Búsqueda en FRAME · ${label}`
        : `Búsqueda en FRAME · ${preset.name}`,
    description:
      works.length === 0
        ? `Ninguna obra verificada del catálogo coincide con ${label}. Prueba con un artista, una categoría o una palabra más breve.`
        : preset.description,
    motif: preset.motif,
    palette: preset.palette,
    atmosphere: "atmosphere" in preset ? preset.atmosphere : undefined,
    workIds: works.map((work) => work.id),
    resolvedWorks: works,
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

export function buildHubDoors(
  discoverySeed: number,
  searchQuery = "",
  remoteWorks?: readonly Artwork[],
  personalTheme: HubTheme = EMPTY_PERSONAL_THEME,
): readonly HubDoor[] {
  const pair = selectDiscoveryPair(discoverySeed);
  const search = searchWorks(searchQuery);
  return [
    { slot: 0, theme: personalTheme },
    { slot: 1, theme: pair.east },
    { slot: 2, theme: pair.south },
    { slot: 3, theme: buildSearchTheme(searchQuery, remoteWorks??search.works) },
  ] as const;
}

/** Obras de un tema, en el orden en que aparecen; nunca duplica identificadores. */
export function getThemeWorks(theme: HubTheme): Artwork[] {
  if(theme.resolvedWorks) return uniqueWorks(theme.resolvedWorks).slice(0,GALLERY_CAPACITY);
  const seen = new Set<number>();
  const works: Artwork[] = [];
  for (const id of theme.workIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const work=getCatalogWork(id);
    if(work)works.push(work);
  }
  return works.slice(0,GALLERY_CAPACITY);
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
