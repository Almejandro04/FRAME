import styles from "./SiteChrome.module.css";

/** Pie sobrio con la atribución de las obras. */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p>FRAME · Prototipo de exposiciones digitales</p>
      <p>Obras e imágenes: The Met y Cleveland Museum of Art, Open Access (dominio público).</p>
    </footer>
  );
}
