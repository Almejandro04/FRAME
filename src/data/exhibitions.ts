import { getWork, type Artwork } from "./works";

/**
 * Datos de la exposición pública de demostración.
 * El orden de `workIds` define las estaciones del recorrido:
 * estación 0 = vestíbulo; estación n = obra n (1..4).
 */
export interface Exhibition {
  readonly slug: string;
  readonly edition: string;
  readonly style: "Terracota";
  readonly title: string;
  /** Partición editorial del título para portada y vestíbulo. */
  readonly titleLines: readonly [string, string];
  readonly kicker: string;
  readonly intro: string;
  readonly readingIntro: string;
  readonly workIds: readonly number[];
}

export const TERRACOTTA_EXHIBITION: Exhibition = {
  slug: "terracota",
  edition: "Terracota / 001",
  style: "Terracota",
  title: "El silencio de la luz.",
  titleLines: ["El silencio", "de la luz."],
  kicker: "Una exposición digital",
  intro:
    "Una sala de arcilla rosada y piedra clara. Cuatro pinturas sobre el instante, el color y la luz.",
  readingIntro:
    "Recorrido de lectura de Terracota / 001. Cuatro pinturas del Metropolitan Museum of Art, en dominio público, con su ficha y su enlace de origen.",
  workIds: [436535, 436525, 435882, 436529],
};

export const DEMO_ROUTE = `/exhibitions/demo`;

export function getExhibitionWorks(exhibition: Exhibition = TERRACOTTA_EXHIBITION): Artwork[] {
  return exhibition.workIds.map(getWork);
}

/** Copia breve para titulares e indicadores de estación. */
export const TOUR_COPY = {
  enter: "Entrar en la galería",
  backToOverview: "Volver al vestíbulo",
  previous: "Obra anterior",
  next: "Siguiente obra",
  readingMode: "Vista de lectura",
  tourMode: "Volver al recorrido",
  museumLink: "Ficha del museo",
  hintOverview: "Desplázate, usa las flechas o pulsa Entrar",
  hintTour: "Desplázate o usa las flechas para recorrer la sala",
  hintEnd: "Fin del recorrido · vuelve al vestíbulo cuando quieras",
  keyboardHelp:
    "Recorrido: flechas derecha e izquierda, Av Pág y Re Pág, o Inicio para volver al vestíbulo. También puedes usar los botones o la rueda del ratón.",
} as const;
