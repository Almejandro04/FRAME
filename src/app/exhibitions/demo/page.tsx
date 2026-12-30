import type { Metadata } from "next";
import { ExhibitionShell } from "@/components/exhibition/ExhibitionShell";
import { TERRACOTTA_EXHIBITION, getExhibitionWorks } from "@/data/exhibitions";
import styles from "./demo.module.css";

export const metadata: Metadata = {
  title: "Terracota / 001 · Recorrido",
  description:
    "Recorrido guiado por la exposición Terracota / 001: cuatro pinturas del Metropolitan Museum of Art en una sala de arcos de arcilla rosada, con vista de lectura y modo estático.",
};

export default function DemoExhibitionPage() {
  const works = getExhibitionWorks(TERRACOTTA_EXHIBITION);

  return (
    <>
      <ExhibitionShell exhibition={TERRACOTTA_EXHIBITION} works={works} />
      <noscript>
        <div className={styles.noscript}>
          <p>
            El recorrido de FRAME necesita JavaScript para mostrar la sala. Actívalo en tu
            navegador y vuelve a cargar la página.
          </p>
        </div>
      </noscript>
    </>
  );
}
