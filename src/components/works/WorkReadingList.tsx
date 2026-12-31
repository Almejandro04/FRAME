import Link from "next/link";
import type { Artwork } from "@/data/works";
import { pad2 } from "@/lib/format";
import styles from "./WorkReadingList.module.css";

interface WorkReadingListProps {
  readonly works: readonly Artwork[];
  /** En la vista de lectura permite saltar a la estación 3D correspondiente. */
  readonly onOpenStation?: (station: number) => void;
  /** Ids de ancla para enlazar cada obra (opcional). */
  readonly anchorPrefix?: string;
}

/**
 * Lista editorial de obras: lámina enmarcada a la izquierda (proporción y
 * color originales) y ficha documental a la derecha. Se comparte entre la
 * vista de lectura del recorrido y el catálogo público.
 */
export function WorkReadingList({ works, onOpenStation, anchorPrefix }: WorkReadingListProps) {
  const total = pad2(works.length);

  return (
    <ol className={styles.list}>
      {works.map((work, index) => {
        const station = index + 1;
        const number = pad2(station);

        return (
          <li key={work.id} id={anchorPrefix ? `${anchorPrefix}-${station}` : undefined} className={styles.work}>
            <div className={styles.plateWrap}>
              <figure className={styles.plate}>
                <div className={styles.frame}>
                  <img
                    src={work.image}
                    width={work.imageWidth}
                    height={work.imageHeight}
                    alt={`${work.title} — ${work.artist}, ${work.date}`}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
              </figure>
            </div>

            <div className={styles.info}>
              <p className={`kicker ${styles.kicker}`}>
                Obra {number} / {total}
              </p>
              <h2 className={styles.title}>{work.title}</h2>
              <p className={styles.artist}>
                <span className={styles.artistName}>{work.artist}</span>
                <span className={styles.sep} aria-hidden="true">
                  ·
                </span>
                <span className={styles.date}>{work.date}</span>
              </p>

              <dl className={styles.meta}>
                <div className={styles.metaRow}>
                  <dt>Medio</dt>
                  <dd>{work.medium}</dd>
                </div>
                <div className={styles.metaRow}>
                  <dt>Dimensiones</dt>
                  <dd>{work.dimensions}</dd>
                </div>
                <div className={styles.metaRow}>
                  <dt>Crédito</dt>
                  <dd>{work.creditLine}</dd>
                </div>
                <div className={styles.metaRow}>
                  <dt>N.º de inventario</dt>
                  <dd>
                    {work.accessionNumber} · {work.museum}
                  </dd>
                </div>
              </dl>

              <div className={styles.actions}>
                <a
                  className={styles.sourceLink}
                  href={work.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ficha de «${work.title}» en The Metropolitan Museum of Art (se abre en otra pestaña)`}
                >
                  Ficha del museo <span aria-hidden="true">↗</span>
                </a>

                {onOpenStation ? (
                  <button type="button" className={styles.action} onClick={() => onOpenStation(station)}>
                    Ver en la sala 3D <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <Link href={`/exhibitions/demo?obra=${station}`} className={styles.action}>
                    Ver en la sala Terracota <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
