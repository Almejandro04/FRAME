import Link from "next/link";
import { BrandMark } from "./BrandMark";
import styles from "./SiteChrome.module.css";

type Section = "inicio" | "recorrido" | "catalogo" | "estudio";

const NAV: readonly { key: Section; href: string; label: string }[] = [
  { key: "recorrido", href: "/exhibitions/demo", label: "Recorrido" },
  { key: "catalogo", href: "/catalog", label: "Catálogo" },
  { key: "estudio", href: "/studio", label: "Estudio" },
];

/** Cabecera editorial para portada, catálogo y estudio. */
export function SiteHeader({ active }: { readonly active: Section }) {
  return (
    <header className={styles.header}>
      <BrandMark className={styles.brand} />
      <nav aria-label="Navegación principal" className={styles.nav}>
        {NAV.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={isActive ? `${styles.link} ${styles.active}` : styles.link}
              aria-current={isActive ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
