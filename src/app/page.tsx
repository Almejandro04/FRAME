import type { Metadata } from "next";
import { HubShell } from "@/components/hub/HubShell";

export const metadata: Metadata = {
  title: "FRAME · Pabellón central",
  description:
    "Pabellón central de FRAME: una sala cuadrada con lucernario de vidrio, cuatro pasillos —Mi galería, dos descubrimientos y Buscar— que se recorren en tres dimensiones con controles de giro preciso.",
};

export default function HomePage() {
  return <HubShell />;
}
