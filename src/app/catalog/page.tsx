import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { WorkReadingList } from "@/components/works/WorkReadingList";
import { WORKS } from "@/data/works";
import styles from "./catalog.module.css";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Catálogo público de las obras disponibles en FRAME: Vincent van Gogh y Paul Cézanne, en dominio público, con ficha documental y enlace al Metropolitan Museum of Art.",
};

export default function CatalogPage() {
  const works = WORKS;

  return (
    <div className={styles.page}>
      <SiteHeader active="catalogo" />

      <main id="contenido" className={styles.main}>
        <header className={styles.head}>
          <div>
            <p className={`kicker ${styles.kicker}`}>
              Colección FRAME
            </p>
            <h1 className={styles.title}>
              Obras para <em>explorar.</em>
            </h1>
          </div>

          <div className={styles.aside}>
            <p className={styles.lead}>
              Consulta las obras disponibles en los pasajes de FRAME.
              Cada lámina conserva la proporción y el color originales de la imagen y se acompaña
              de su ficha documental y del enlace oficial al museo.
            </p>
            <p className={styles.note}>
              <span>Procedencia</span>
              The Metropolitan Museum of Art · Open Access · Obras en dominio público
            </p>
          </div>
        </header>

        <WorkReadingList works={works} />

        <div className={styles.ctaRow}>
          <Link href="/" className={styles.cta}>
            Volver a la galería 3D <span aria-hidden="true">→</span>
          </Link>
          <Link href="/studio" className={styles.textLink}>
            Conocer el estudio de curación
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
