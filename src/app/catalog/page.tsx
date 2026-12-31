import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";
import styles from "./catalog.module.css";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Catálogo público de las obras disponibles en FRAME: obras de dominio público de museos, con ficha documental y enlaces originales.",
};

export default function CatalogPage() {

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
              Miradas que cruzan <em>el tiempo.</em>
            </h1>
          </div>

          <div className={styles.aside}>
            <p className={styles.lead}>
              Entre siglos, paisajes y rostros, cada obra abre una ventana a otra mirada.
              Las reproducciones conservan la proporción y el color de la imagen original,
              con su ficha documental y su enlace al museo.
            </p>
            <p className={styles.note}>
              <span>Procedencia</span>
              The Met y Cleveland Museum of Art · Open Access · CC0
            </p>
          </div>
        </header>

        <CatalogBrowser />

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
