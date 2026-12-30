"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/site/BrandMark";
import { TOUR_COPY, type Exhibition } from "@/data/exhibitions";
import type { Artwork } from "@/data/works";
import { clampInt, parseStationParam } from "@/lib/format";
import { hasWebGL, prefersReadingByDevice } from "@/lib/webgl";
import { ArtworkCaption } from "./ArtworkCaption";
import styles from "./Exhibition.module.css";
import { FallbackScene } from "./FallbackScene";
import { IntroPanel } from "./IntroPanel";
import { ReadingView } from "./ReadingView";
import { SceneBoundary } from "./SceneBoundary";
import { TourFooter } from "./TourFooter";

const GalleryCanvas = dynamic(() => import("./scene/GalleryCanvas"), {
  ssr: false,
  loading: () => null,
});

type Mode = "guided" | "reading";
type GlState = "ok" | "failed";

interface ExhibitionShellProps {
  readonly exhibition: Exhibition;
  readonly works: readonly Artwork[];
}

/**
 * Orquestador del recorrido público (sin login):
 * - estación 0 = vestíbulo vacío; estaciones 1..N = obras.
 * - Modos: recorrido guiado (3D o estático sin WebGL) y vista de lectura.
 * - Entradas: scroll, rueda, gesto táctil, teclado, botones y clic en obra.
 * - La URL refleja `?vista=lectura` y `?obra=N` sin recargar la página.
 */
export function ExhibitionShell({ exhibition, works }: ExhibitionShellProps) {
  const total = works.length;

  const [booted, setBooted] = useState(false);
  const [mode, setMode] = useState<Mode>("guided");
  const [station, setStation] = useState(0);
  const [glState, setGlState] = useState<GlState>("ok");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const stationRef = useRef(0);
  const modeRef = useRef<Mode>("guided");
  stationRef.current = station;
  modeRef.current = mode;

  /* ----- Arranque en cliente: URL, dispositivo, WebGL y movimiento ----- */

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vista = params.get("vista");
    const initialStation = parseStationParam(params.get("obra"), total) ?? 0;
    const wantsReading = vista === "lectura" || (vista !== "3d" && prefersReadingByDevice());

    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setStation(initialStation);
    setMode(wantsReading ? "reading" : "guided");
    setGlState(hasWebGL() ? "ok" : "failed");
    setBooted(true);
  }, [total]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  /* ----- URL compartible (sin persistencia): vista y obra activa ----- */

  useEffect(() => {
    if (!booted) return;
    const url = new URL(window.location.href);
    if (mode === "reading") {
      url.searchParams.set("vista", "lectura");
    } else {
      url.searchParams.set("vista", "3d");
    }
    if (station > 0) {
      url.searchParams.set("obra", String(station));
    } else {
      url.searchParams.delete("obra");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [booted, mode, station]);

  /* ----- Navegación entre estaciones y modos ----- */

  const goTo = useCallback(
    (target: number) => {
      setStation(clampInt(target, 0, total));
    },
    [total],
  );

  const stepBy = useCallback(
    (delta: number) => {
      setStation((current) => clampInt(current + delta, 0, total));
    },
    [total],
  );

  const openReading = useCallback(() => {
    setMode("reading");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const openGuided = useCallback(() => {
    setSceneReady(false);
    setMode("guided");
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const openStation = useCallback(
    (target: number) => {
      setStation(clampInt(target, 0, total));
      setSceneReady(false);
      setMode("guided");
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    [total],
  );

  const enterGallery = useCallback(() => goTo(1), [goTo]);

  /* ----- Escena: listo / error / selección de obra ----- */

  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  const handleSceneFailure = useCallback(() => {
    // Al cambiar a la vista de lectura el lienzo se desmonta a propósito: la
    // pérdida de contexto de ese cierre no debe marcar la sala como fallida.
    if (modeRef.current !== "guided") return;
    setSceneReady(false);
    setGlState((current) => (current === "failed" ? current : "failed"));
  }, []);

  const handleSelectArtwork = useCallback(
    (target: number) => {
      goTo(target);
    },
    [goTo],
  );

  /* ----- Rueda, gesto táctil, botones y teclado (solo recorrido) ----- */

  useEffect(() => {
    if (!booted || mode !== "guided") return;
    const node = stageRef.current;
    if (!node) return;

    let lastWheel = 0;

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 6) return;

      // Si la ficha tiene desbordamiento interno, primero se desplaza ella.
      const target = event.target as Element | null;
      const caption = target?.closest?.("[data-caption]") as HTMLElement | null;
      if (caption) return;

      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel < 760) return;
      lastWheel = now;
      stepBy(event.deltaY > 0 ? 1 : -1);
    };

    let touchStartY: number | null = null;

    const onTouchStart = (event: TouchEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.("[data-caption], button, a, header, footer")) {
        touchStartY = null;
        return;
      }
      touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null;
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (touchStartY === null) return;
      const endY = event.changedTouches[0]?.clientY ?? touchStartY;
      const delta = touchStartY - endY;
      touchStartY = null;
      if (Math.abs(delta) > 56) {
        stepBy(delta > 0 ? 1 : -1);
      }
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    node.addEventListener("touchstart", onTouchStart, { passive: true });
    node.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchend", onTouchEnd);
    };
  }, [booted, mode, stepBy]);

  useEffect(() => {
    if (!booted || mode !== "guided") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          target.isContentEditable ||
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" || (event.key !== "Escape" && Boolean(target.closest?.("[data-caption]")))
        ) {
          return;
        }
      }

      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
          event.preventDefault();
          stepBy(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          stepBy(-1);
          break;
        case "Home":
          event.preventDefault();
          goTo(0);
          break;
        case "End":
          event.preventDefault();
          goTo(total);
          break;
        case "Escape":
          if (stationRef.current > 0) {
            event.preventDefault();
            goTo(0);
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [booted, goTo, mode, stepBy, total]);

  /* ----- Render ----- */

  if (!booted) {
    return (
      <main id="contenido" className={styles.boot} data-testid="boot-screen">
        <BrandMark className={styles.bootBrand} />
        <span className={styles.loaderArch} aria-hidden="true" />
        <p className={styles.loaderText} role="status">
          Preparando la sala…
        </p>
      </main>
    );
  }

  if (mode === "reading") {
    return (
      <ReadingView
        exhibition={exhibition}
        works={works}
        onBackToTour={openGuided}
        onOpenStation={openStation}
      />
    );
  }

  const activeWork = station > 0 ? works[station - 1] : null;
  const loaderHidden = glState === "failed" || sceneReady;
  const hint =
    station === 0 ? TOUR_COPY.hintOverview : station >= total ? TOUR_COPY.hintEnd : TOUR_COPY.hintTour;
  const announcement =
    station === 0
      ? "Vestíbulo de la exposición. Pulsa Entrar en la galería para comenzar."
      : `Obra ${station} de ${total}: ${activeWork?.title ?? ""}, de ${activeWork?.artist ?? ""}.`;

  return (
    <main
      id="contenido"
      ref={stageRef}
      className={styles.tour}
      data-mode="guided"
      data-station={station}
      data-gl={glState}
      data-ready={sceneReady ? "true" : "false"}
      aria-label={`Recorrido guiado de la exposición ${exhibition.edition}`}
    >
      {glState === "ok" ? (
        <div className={styles.stage} aria-hidden="true">
          <SceneBoundary onError={handleSceneFailure}>
            <GalleryCanvas
              station={station}
              works={works}
              reducedMotion={reducedMotion}
              onReady={handleSceneReady}
              onFailure={handleSceneFailure}
              onSelectArtwork={handleSelectArtwork}
            />
          </SceneBoundary>
        </div>
      ) : (
        <div className={styles.fallbackLayer}>
          <FallbackScene station={station} works={works} />
        </div>
      )}

      <div
        className={station === 0 ? `${styles.scrim} ${styles.scrimIntro}` : styles.scrim}
        aria-hidden="true"
      />

      <header className={styles.topbar}>
        <BrandMark className={styles.brandInTour} />
        <span className={styles.edition}>
          {exhibition.edition}
          <span className={styles.editionExtra}> · {exhibition.style}</span>
        </span>
        <div className={styles.topActions}>
          <Link href="/catalog" className={styles.topLink}>
            Catálogo
          </Link>
          <button type="button" className={styles.quiet} onClick={openReading}>
            {TOUR_COPY.readingMode}
          </button>
        </div>
      </header>

      <div className={styles.loader} data-hidden={loaderHidden} aria-hidden={loaderHidden}>
        <span className={styles.loaderArch} aria-hidden="true" />
        <p className={styles.loaderText} role="status">
          Preparando la sala…
        </p>
      </div>

      {glState === "failed" ? (
        <p className={styles.modeNote} role="status">
          Recorrido estático · sin WebGL
        </p>
      ) : null}

      {station === 0 ? (
        <IntroPanel exhibition={exhibition} onEnter={enterGallery} />
      ) : activeWork ? (
        <ArtworkCaption
          key={activeWork.id}
          work={activeWork}
          station={station}
          total={total}
          onOverview={() => goTo(0)}
        />
      ) : null}

      <TourFooter
        station={station}
        total={total}
        hint={hint}
        onPrevious={() => goTo(station - 1)}
        onNext={() => goTo(station + 1)}
      />

      <p className="sr-only">{TOUR_COPY.keyboardHelp}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </main>
  );
}
