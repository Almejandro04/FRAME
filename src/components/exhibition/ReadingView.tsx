"use client";

import Link from "next/link";
import { BrandMark } from "@/components/site/BrandMark";
import { WorkReadingList } from "@/components/works/WorkReadingList";
import { TOUR_COPY, type Exhibition } from "@/data/exhibitions";
import type { Artwork } from "@/data/works";
import { pad2 } from "@/lib/format";
import styles from "./ReadingView.module.css";

interface ReadingViewProps {
  readonly exhibition: Exhibition;
  readonly works: readonly Artwork[];
  readonly onBackToTour: () => void;
  readonly onOpenStation: (station: number) => void;
}

/**
 * Vista de lectura y respaldo accesible del recorrido: sin WebGL, sin
 * animaciones y con navegación normal de documento. También es el modo por
 * defecto en pantallas móviles.
 */
export function ReadingView({ exhibition, works, onBackToTour, onOpenStation }: ReadingViewProps) {
  return (
    <div className={styles.reading} data-mode="reading">
      <header className={styles.top}>
        <BrandMark className={styles.brand} />
        <div className={styles.actions}>
          <Link href="/catalog" className={styles.link}>
            Catálogo
          </Link>
          <button type="button" className={styles.backButton} onClick={onBackToTour}>
            <span aria-hidden="true">←</span> {TOUR_COPY.tourMode}
          </button>
        </div>
      </header>

      <main id="contenido" className={styles.inner}>
        <header className={styles.head}>
          <p className={`kicker ${styles.kicker}`}>
            {exhibition.kicker} · {exhibition.edition} · Vista de lectura
          </p>
          <h1 className={styles.title}>{exhibition.title}</h1>
          <p className={styles.lead}>{exhibition.readingIntro}</p>

          <nav aria-label="Obras en esta página" className={styles.jump}>
            {works.map((work, index) => (
              <a
                key={work.id}
                href={`#obra-lectura-${index + 1}`}
                className={styles.jumpLink}
                aria-label={`Ir a la obra ${index + 1} de ${works.length}: ${work.title}`}
              >
                <span aria-hidden="true">{pad2(index + 1)}</span>
                {work.artist}
              </a>
            ))}
          </nav>
        </header>

        <WorkReadingList works={works} onOpenStation={onOpenStation} anchorPrefix="obra-lectura" />

        <footer className={styles.tail}>
          <p>Imágenes y datos: The Metropolitan Museum of Art, Open Access · Obras en dominio público.</p>
          <div className={styles.tailActions}>
            <Link href="/catalog" className={styles.tailLink}>
              Ver catálogo completo <span aria-hidden="true">→</span>
            </Link>
            <button type="button" className={styles.tailButton} onClick={onBackToTour}>
              {TOUR_COPY.tourMode} <span aria-hidden="true">→</span>
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
