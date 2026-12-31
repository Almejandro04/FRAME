/**
 * Obras verificadas de la exposición Terracota / 001.
 *
 * - Los cuatro assets de `public/art/` son copia exacta de los archivos de
 *   `reference/dist/assets/` (imágenes Open Access del Metropolitan Museum of Art).
 * - Los metadatos se contrastaron con la API pública de The Met
 *   (collectionapi.metmuseum.org/public/collection/v1/objects/:id) el 28-12-2026:
 *   isPublicDomain = true en las cuatro obras.
 * - `imageWidth` / `imageHeight` son las dimensiones intrínsecas del asset y se
 *   usan para conservar la proporción original en la escena y en la lectura.
 */

export interface Artwork {
  readonly id: number;
  readonly title: string;
  readonly artist: string;
  readonly date: string;
  readonly medium: string;
  readonly dimensions: string;
  readonly creditLine: string;
  readonly accessionNumber: string;
  /** Ruta pública local del asset (copia exacta del archivo de referencia). */
  readonly image: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
  /** Ficha oficial de la obra en The Metropolitan Museum of Art. */
  readonly source: string;
  readonly museum: "The Metropolitan Museum of Art" | "Cleveland Museum of Art" | "Art Institute of Chicago";
  readonly provider?: "met" | "cleveland" | "chicago";
  readonly providerId?: string;
  readonly license?: "CC0";
  readonly category?: string;
  readonly keywords?: readonly string[];
  readonly dominantColor?: string;
  readonly sha256?: string;
  readonly remoteImage?: string;
  readonly publicDomain: true;
}

export const WORKS: readonly Artwork[] = [
  {
    id: 436535,
    title: "Wheat Field with Cypresses",
    artist: "Vincent van Gogh",
    date: "1889",
    medium: "Oil on canvas",
    dimensions: "28 13/16 × 36 3/4 in. (73.2 × 93.4 cm)",
    creditLine: "Purchase, The Annenberg Foundation Gift, 1993",
    accessionNumber: "1993.132",
    image: "/art/art-436535.jpg",
    imageWidth: 599,
    imageHeight: 477,
    source: "https://www.metmuseum.org/art/collection/search/436535",
    museum: "The Metropolitan Museum of Art",
    publicDomain: true,
  },
  {
    id: 436525,
    title: "Bouquet of Flowers in a Vase",
    artist: "Vincent van Gogh",
    date: "1890",
    medium: "Oil on canvas",
    dimensions: "25 5/8 × 21 1/4 in. (65.1 × 54 cm)",
    creditLine:
      "The Walter H. and Leonore Annenberg Collection, Gift of Walter H. and Leonore Annenberg, 1993, Bequest of Walter H. Annenberg, 2002",
    accessionNumber: "1993.400.4",
    image: "/art/art-436525.jpg",
    imageWidth: 520,
    imageHeight: 624,
    source: "https://www.metmuseum.org/art/collection/search/436525",
    museum: "The Metropolitan Museum of Art",
    publicDomain: true,
  },
  {
    id: 435882,
    title: "Still Life with Apples and a Pot of Primroses",
    artist: "Paul Cézanne",
    date: "ca. 1890",
    medium: "Oil on canvas",
    dimensions: "28 3/4 × 36 3/8 in. (73 × 92.4 cm)",
    creditLine: "Bequest of Sam A. Lewisohn, 1951",
    accessionNumber: "51.112.1",
    image: "/art/art-435882.jpg",
    imageWidth: 600,
    imageHeight: 476,
    source: "https://www.metmuseum.org/art/collection/search/435882",
    museum: "The Metropolitan Museum of Art",
    publicDomain: true,
  },
  {
    id: 436529,
    title: "L'Arlésienne: Madame Joseph-Michel Ginoux (Marie Julien, 1848–1911)",
    artist: "Vincent van Gogh",
    date: "1888–89",
    medium: "Oil on canvas",
    dimensions: "36 × 29 in. (91.4 × 73.7 cm)",
    creditLine: "Bequest of Sam A. Lewisohn, 1951",
    accessionNumber: "51.112.3",
    image: "/art/art-436529.jpg",
    imageWidth: 496,
    imageHeight: 624,
    source: "https://www.metmuseum.org/art/collection/search/436529",
    museum: "The Metropolitan Museum of Art",
    publicDomain: true,
  },
] as const;

export function getWork(id: number): Artwork {
  const work = WORKS.find((item) => item.id === id);
  if (!work) {
    throw new Error(`Obra desconocida en los datos de FRAME: ${id}`);
  }
  return work;
}

/** Atribución breve reutilizable en fichas y créditos. */
export const OPEN_ACCESS_CREDIT =
  "The Metropolitan Museum of Art · Open Access (dominio público)";
