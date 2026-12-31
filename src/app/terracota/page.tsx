import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { TERRACOTTA_EXHIBITION, getExhibitionWorks } from "@/data/exhibitions";
import { pad2 } from "@/lib/format";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "FRAME · El silencio de la luz",
  description:
    "FRAME es un prototipo de exposiciones digitales: Terracota / 001 propone un recorrido guiado por una sala de arcos de arcilla rosada con cuatro pinturas en dominio público del Metropolitan Museum of Art.",
};

const STEPS = [
  {
    title: "Entra en la sala",
    text: "Un vestíbulo vacío, arcos de medio punto y luz cálida. La primera obra espera al fondo, sin prisa.",
  },
  {
    title: "Recorre con un gesto",
    text: "Desplázate, usa las flechas del teclado o los botones. La cámara te lleva de una obra a la siguiente y detiene el encuadre en cada ficha.",
  },
  {
    title: "Lee cuando quieras",
    text: "La vista de lectura reúne las cuatro obras con su ficha completa y su enlace al museo. También es el modo previsto para móvil y para quien prefiere la página quieta.",
  },
] as const;

export default function TerracotaPage() {
  const works = getExhibitionWorks(TERRACOTTA_EXHIBITION);
  const [heroWork, secondWork] = works;

  return (
    <div className={styles.page}>
      <SiteHeader active="inicio" />

      <main id="contenido">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className={`kicker ${styles.heroKicker}`}>
              Exposiciones digitales · Prototipo
            </p>
            <h1 id="hero-title" className={`display-title ${styles.heroTitle}`}>
              El silencio <em>de la luz.</em>
            </h1>
            <p className={styles.heroLead}>
              FRAME convierte una selección de obras en una sala que se recorre. Terracota / 001
              abre cuatro pinturas del Metropolitan Museum of Art en un espacio de arcilla rosada y
              piedra clara, con la luz justa para mirarlas de nuevo.
            </p>

            <div className={styles.heroActions}>
              <Link href="/exhibitions/demo" className={styles.primary}>
                Entrar en la exposición <span aria-hidden="true">→</span>
              </Link>
              <Link href="/catalog" className={styles.secondary}>
                Ver catálogo
              </Link>
            </div>

            <dl className={styles.facts}>
              <div>
                <dt>Exposición</dt>
                <dd>Terracota / 001</dd>
              </div>
              <div>
                <dt>Obras</dt>
                <dd>4 pinturas</dd>
              </div>
              <div>
                <dt>Origen</dt>
                <dd>The Met · Open Access</dd>
              </div>
            </dl>
          </div>

          <div className={styles.heroVisual}>
            <svg
              className={styles.arches}
              viewBox="0 0 640 720"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="landing-haze" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f4e3d6" stopOpacity="0.78" />
                  <stop offset="0.55" stopColor="#e2c3b2" stopOpacity="0.18" />
                  <stop offset="1" stopColor="#b98e80" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="landing-niche" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff8ef" />
                  <stop offset="0.6" stopColor="#f4e2d2" />
                  <stop offset="1" stopColor="#debca8" />
                </linearGradient>
              </defs>
              <rect width="640" height="720" fill="url(#landing-haze)" />
              <g fill="none" strokeLinecap="butt">
                <path
                  d="M 118 720 V 392 A 202 202 0 0 1 522 392 V 720"
                  stroke="#f1dfd2"
                  strokeWidth="34"
                  opacity="0.4"
                />
                <path
                  d="M 162 720 V 398 A 158 158 0 0 1 478 398 V 720"
                  stroke="#b0857a"
                  strokeWidth="14"
                  opacity="0.55"
                />
                <path
                  d="M 214 720 V 404 A 106 106 0 0 1 426 404 V 720"
                  stroke="#f6e7db"
                  strokeWidth="8"
                  opacity="0.6"
                />
                <path
                  d="M 244 720 V 410 A 76 76 0 0 1 396 410 V 720 Z"
                  fill="url(#landing-niche)"
                  stroke="#efdccc"
                  strokeWidth="5"
                  opacity="0.72"
                />
              </g>
              <ellipse cx="320" cy="660" rx="250" ry="56" fill="#ffe2c2" opacity="0.22" />
            </svg>

            {heroWork ? (
              <figure className={styles.frameA}>
                <img
                  src={heroWork.image}
                  width={heroWork.imageWidth}
                  height={heroWork.imageHeight}
                  alt={`${heroWork.title}, de ${heroWork.artist} (${heroWork.date})`}
                  decoding="async"
                />
              </figure>
            ) : null}

            {secondWork ? (
              <figure className={styles.frameB}>
                <img
                  src={secondWork.image}
                  width={secondWork.imageWidth}
                  height={secondWork.imageHeight}
                  alt={`${secondWork.title}, de ${secondWork.artist} (${secondWork.date})`}
                  decoding="async"
                />
              </figure>
            ) : null}

            <p className={styles.heroTag}>
              Terracota / 001 <span>sala en tres dimensiones</span>
            </p>
          </div>
        </section>

        <section className={styles.steps} aria-labelledby="steps-title">
          <div className={styles.sectionHead}>
            <div>
              <p className={`kicker ${styles.sectionKicker}`}>El recorrido</p>
              <h2 id="steps-title" className={`display-title ${styles.sectionTitle}`}>
                Una sala, cuatro obras, tres maneras de entrar.
              </h2>
            </div>
            <p className={styles.sectionNote}>
              Sin cuentas ni descargas. Si tu dispositivo no puede dibujar la sala o prefieres una
              cámara quieta, la exposición sigue disponible como lectura.
            </p>
          </div>

          <ol className={styles.stepsGrid}>
            {STEPS.map((step, index) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">
                  {pad2(index + 1)}
                </span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.band} aria-labelledby="band-title">
          <div className={styles.bandInner}>
            <div>
              <p className={`kicker ${styles.bandKicker}`}>
                {TERRACOTTA_EXHIBITION.kicker} · {TERRACOTTA_EXHIBITION.edition}
              </p>
              <h2 id="band-title" className={`display-title ${styles.bandTitle}`}>
                El silencio <em>de la luz.</em>
              </h2>
              <p className={styles.bandText}>
                Cuatro pinturas de Vincent van Gogh y Paul Cézanne, realizadas entre 1888 y 1890,
                se encuentran en una nave de arcos repetidos. La arcilla rosada enmarca, la piedra
                clara enfría y cada lienzo conserva su color original.
              </p>
              <div className={styles.bandActions}>
                <Link href="/exhibitions/demo" className={styles.bandPrimary}>
                  Recorrer la exposición <span aria-hidden="true">→</span>
                </Link>
                <Link href="/catalog" className={styles.bandLink}>
                  Ver las obras en el catálogo
                </Link>
              </div>
            </div>

            <ol className={styles.bandList} aria-label="Obras de Terracota / 001">
              {works.map((work, index) => (
                <li key={work.id}>
                  <Link href={`/exhibitions/demo?obra=${index + 1}`} className={styles.bandItem}>
                    <span className={styles.bandItemNum} aria-hidden="true">
                      {pad2(index + 1)}
                    </span>
                    <span>
                      <span className={styles.bandItemTitle}>{work.title}</span>
                      <span className={styles.bandItemArtist}>
                        {work.artist} · {work.date}
                      </span>
                    </span>
                    <span className={styles.bandItemArrow} aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.next} aria-labelledby="next-title">
          <div className={styles.nextCopy}>
            <p className={`kicker ${styles.nextKicker}`}>Siguiente fase</p>
            <h2 id="next-title" className={styles.nextTitle}>
              El estudio de curación está en camino.
            </h2>
            <p className={styles.nextText}>
              Todavía no está construido. Este prototipo no tiene editor, ni inicio de sesión, ni
              guarda datos: solo la sala, el catálogo y la documentación para conectar la
              persistencia cuando existan credenciales propias.
            </p>
          </div>
          <Link href="/studio" className={styles.nextLink}>
            Ver el plan del estudio <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
