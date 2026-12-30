"use client";

import { TOUR_COPY } from "@/data/exhibitions";
import type { Artwork } from "@/data/works";
import { pad2 } from "@/lib/format";
import styles from "./Exhibition.module.css";

interface ArtworkCaptionProps {
  readonly work: Artwork;
  readonly station: number;
  readonly total: number;
  readonly onOverview: () => void;
}

/** Ficha de la obra activa: etiqueta de museo en piedra clara, a la derecha. */
export function ArtworkCaption({ work, station, total, onOverview }: ArtworkCaptionProps) {
  return (
    <aside
      className={styles.caption}
      data-caption
      tabIndex={0}
      aria-label={`Ficha de la obra ${station} de ${total}: ${work.title}`}
    >
      <p className={`kicker ${styles.captionKicker}`}>
        Obra {pad2(station)} / {pad2(total)}
      </p>
      <div className={styles.captionRule} aria-hidden="true" />

      <h2 className={styles.captionTitle}>{work.title}</h2>
      <p className={styles.captionArtist}>{work.artist}</p>
      <p className={styles.captionDate}>{work.date}</p>

      <dl className={styles.captionMeta}>
        <div>
          <dt>Medio</dt>
          <dd>{work.medium}</dd>
        </div>
        <div>
          <dt>Dimensiones</dt>
          <dd>{work.dimensions}</dd>
        </div>
        <div>
          <dt>Crédito</dt>
          <dd>{work.creditLine}</dd>
        </div>
        <div>
          <dt>N.º de inventario</dt>
          <dd>
            {work.accessionNumber} · {work.museum}
          </dd>
        </div>
      </dl>

      <div className={styles.captionActions}>
        <a
          className={styles.sourceLink}
          href={work.source}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ficha de «${work.title}» en The Metropolitan Museum of Art (se abre en otra pestaña)`}
        >
          {TOUR_COPY.museumLink} <span aria-hidden="true">↗</span>
        </a>
        <button type="button" className={styles.overviewButton} onClick={onOverview}>
          <span aria-hidden="true">←</span> {TOUR_COPY.backToOverview}
        </button>
      </div>
    </aside>
  );
}
