import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { pad2 } from "@/lib/format";
import styles from "./studio.module.css";

export const metadata: Metadata = {
  title: "Estudio de curación · Próxima fase",
  description:
    "El estudio de curación de FRAME es la siguiente fase del proyecto: todavía no existe editor, inicio de sesión ni persistencia. Aquí se describe su alcance previsto y la base técnica ya documentada.",
};

const PLANNED = [
  {
    title: "Crear una exposición",
    tag: "Planificado",
    text: "Un espacio privado para dar título, edición y estilo a un proyecto, con borradores que solo ve su autor y la opción de volver a ellos antes de publicar.",
  },
  {
    title: "Elegir obras y salas",
    tag: "Planificado",
    text: "Búsqueda de obras en dominio público en proveedores como The Met y Cleveland Museum of Art, y organización de las piezas en salas y estaciones del recorrido.",
  },
  {
    title: "Escribir y ordenar",
    tag: "Planificado",
    text: "Textos de sala y de obra, reordenación de piezas y vista previa del recorrido con la misma cámara y la misma luz que verá el visitante.",
  },
  {
    title: "Publicar una instantánea",
    tag: "Planificado",
    text: "La publicación generaría una copia inmutable y de solo lectura para el público. Editar el borrador después no alteraría lo ya publicado.",
  },
] as const;

const BOUNDARIES = [
  "No hay editor ni formularios que simulen guardar cambios.",
  "No hay inicio de sesión, cuentas ni credenciales de Supabase en el proyecto.",
  "No hay persistencia remota ni base de datos conectada.",
  "La visita usa obras verificadas de la colección local y de los museos conectados.",
] as const;

export default function StudioPage() {
  return (
    <div className={styles.page}>
      <SiteHeader active="estudio" />

      <main id="contenido" className={styles.main}>
        <header className={styles.head}>
          <p className={`kicker ${styles.kicker}`}>Próxima fase · Estudio de curación</p>
          <h1 className={styles.title}>
            El taller donde nacerán <em>las salas.</em>
          </h1>
          <p className={styles.lead}>
            Toda galería comienza con una mirada. El estudio permitirá componer y publicar
            recorridos digitales con obras de dominio público. Por ahora, el atrio, sus pasajes
            y el catálogo son los primeros espacios de ese horizonte.
          </p>
          <p className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            Planificado · No disponible en este prototipo
          </p>
        </header>

        <section className={styles.grid} aria-label="Alcance previsto del estudio">
          {PLANNED.map((item, index) => (
            <article key={item.title} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.cardNum} aria-hidden="true">
                  {pad2(index + 1)}
                </span>
                <span className={styles.cardTag}>{item.tag}</span>
              </div>
              <h2 className={styles.cardTitle}>{item.title}</h2>
              <p className={styles.cardText}>{item.text}</p>
            </article>
          ))}
        </section>

        <section className={styles.boundary} aria-labelledby="boundary-title">
          <div>
            <h2 id="boundary-title" className={styles.boundaryTitle}>
              Lo que este prototipo no hace
            </h2>
            <p className={styles.boundaryText}>
              El estudio es, por ahora, una especificación. El catálogo consulta museos, pero aún no hay cuentas ni persistencia para las exposiciones propias.
            </p>
          </div>
          <ul className={styles.boundaryList}>
            {BOUNDARIES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className={styles.foundation} aria-labelledby="foundation-title">
          <div>
            <h2 id="foundation-title" className={styles.foundationTitle}>
              La base ya está documentada
            </h2>
            <p className={styles.foundationText}>
              La persistencia futura se apoya en Supabase (PostgreSQL con Row Level Security). La
              migración inicial define las tablas, las políticas de dueño y la lectura pública
              limitada a instantáneas publicadas; las variables de entorno se documentan sin
              credenciales reales. Nada de esto se aplica ni se conecta todavía.
            </p>
          </div>
          <ul className={styles.codeList}>
            <li>
              <code>exhibitions</code> Exposiciones del curador, con estado de borrador o publicado.
            </li>
            <li>
              <code>rooms</code> Salas y estilos de cada exposición.
            </li>
            <li>
              <code>exhibition_artworks</code> Obras enlazadas y su orden en el recorrido.
            </li>
            <li>
              <code>exhibition_snapshots</code> Copias públicas e inmutables de lo publicado.
            </li>
            <li>
              <code>supabase/migrations/0001_initial_schema.sql</code> Migración inicial revisable.
            </li>
            <li>
              <code>.env.example</code> Variables previstas, vacías y sin secretos.
            </li>
          </ul>
        </section>

        <div className={styles.actions}>
          <Link href="/" className={styles.primary}>
            Recorrer la galería <span aria-hidden="true">→</span>
          </Link>
          <Link href="/catalog" className={styles.secondary}>
            Explorar el catálogo
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
