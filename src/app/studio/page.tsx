import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StudioShell } from "@/components/studio/StudioShell";
import styles from "./studio.module.css";

export const metadata: Metadata = {
  title: "Estudio de curación",
  description:
    "El Estudio de FRAME: compón una galería con obras verificadas del catálogo local, ordénalas y previsualiza el pasillo. El borrador se guarda en este navegador o, si hay cuenta configurada, en tu cuenta.",
};

export default function StudioPage() {
  return (
    <div className={styles.page}>
      <SiteHeader active="estudio" />

      <main id="contenido" className={styles.main}>
        <StudioShell />
      </main>

      <SiteFooter />
    </div>
  );
}
