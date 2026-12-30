"use client";

import { TOUR_COPY } from "@/data/exhibitions";
import { pad2 } from "@/lib/format";
import styles from "./Exhibition.module.css";

interface TourFooterProps {
  readonly station: number;
  readonly total: number;
  readonly hint: string;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

/** Pie del recorrido: posición, progreso, pista de uso y botones anterior/siguiente. */
export function TourFooter({ station, total, hint, onPrevious, onNext }: TourFooterProps) {
  const progress = total > 0 ? (station / total) * 100 : 0;

  return (
    <footer className={styles.footer}>
      <div className={styles.position}>
        <span aria-hidden="true">
          {pad2(station)} / {pad2(total)}
        </span>
        <span className="sr-only">
          Estación {station} de {total}
        </span>
        <span className={styles.progress} aria-hidden="true">
          <span className={styles.progressFill} style={{ width: `${progress}%` }} />
        </span>
      </div>

      <p className={styles.hint}>{hint}</p>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.control}
          onClick={onPrevious}
          disabled={station === 0}
          aria-label={TOUR_COPY.previous}
          title={TOUR_COPY.previous}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              d="M19 12H5m6-6-6 6 6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className={styles.control}
          onClick={onNext}
          disabled={station === total}
          aria-label={TOUR_COPY.next}
          title={TOUR_COPY.next}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              d="M5 12h14m-6-6 6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </footer>
  );
}
