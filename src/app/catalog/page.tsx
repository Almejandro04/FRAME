import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { WorkReadingList } from "@/components/works/WorkReadingList";
import { TERRACOTTA_EXHIBITION, getExhibitionWorks } from "@/data/exhibitions";
import styles from "./catalog.module.css";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Catálogo público de las cuatro obras de la exposición Terracota / 001: Vincent van Gogh y Paul Cézanne, en dominio público, con ficha documental y enlace al Metropolitan Museum of Art.",
};

export default function CatalogPage() {
  const works = getExhibitionWorks(TERRACOTTA_EXHIBITION);

  return (
    <div className={styles.page}>
      <SiteHeader active="catalogo" />

      <main id="contenido" className={styles.main}>
        <header className={styles.head}>
          <div>
            <p className={`kicker ${styles.kicker}`}>
              Catálogo público · {TERRACOTTA_EXHIBITION.edition}
            </p>
            <h1 className={styles.title}>
              Cuatro obras, <em>una sala.</em>
            </h1>
          </div>

          <div className={styles.aside}>
            <p className={styles.lead}>
              Las pinturas que recorren la sala Terracota, reunidas como catálogo de consulta.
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
          <Link href="/exhibitions/demo" className={styles.cta}>
            Recorrer la exposición en 3D <span aria-hidden="true">→</span>
          </Link>
          <Link href="/" className={styles.textLink}>
            Volver a la portada
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
