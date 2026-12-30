import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <SiteHeader active="inicio" />
      <main id="contenido" className={styles.main}>
        <div className={styles.inner}>
          <span className={styles.arch} aria-hidden="true" />
          <p className={`kicker ${styles.kicker}`}>Error 404 · Sala no encontrada</p>
          <h1 className={styles.title}>
            Esta puerta no da <em>a ninguna sala.</em>
          </h1>
          <p className={styles.text}>
            La página que buscabas no existe o ha cambiado de lugar. Puedes volver a la portada,
            entrar en la exposición Terracota o consultar el catálogo de obras.
          </p>
          <div className={styles.actions}>
            <Link href="/" className={styles.primary}>
              Volver a la portada <span aria-hidden="true">→</span>
            </Link>
            <Link href="/exhibitions/demo" className={styles.secondary}>
              Ir a la exposición
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
