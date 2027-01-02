"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type TouchEvent,
  type WheelEvent,
} from "react";
import { BrandMark } from "@/components/site/BrandMark";
import { normalizeHeading, HUB_SLOTS, headingInfo, type DoorSlot, type Heading } from "@/data/hubSpace";
import {
  buildHubDoors,
  demoSeedForTheme,
  DISCOVERY_THEMES,
  dailyDiscoverySeed,
  EMPTY_PERSONAL_THEME,
  getThemeWorks,
  nextDiscoverySeed,
  normalizeText,
  SEARCH_CHIPS,
  searchWorks,
  type HubDoor,
  type HubTheme,
} from "@/data/hubThemes";
import { buildStudioPersonalTheme, isStudioPreviewSearch, readOrCreateLocalGalleryIdentity, readStudioDraft, type StudioDraft } from "@/data/studioDraft";
import { fetchRemoteStudioDraft, fetchStudioSession, remoteDraftToStudioDraft, STUDIO_AUTH_CHANGE_KEY } from "@/data/studioRemote";
import { allowsStationShortcut, beginIntro, completeRise, recoverPhaseAfterContextLoss, resolveRenderMode, type HubPhase } from "@/data/hubState";
import { clampStation } from "@/data/hubBays";
import { getStationLabelAnchor } from "@/data/hubCamera";
import type { Artwork } from "@/data/works";
import { useMuseumResults } from "@/components/catalog/useMuseumResults";
import { CATALOG_WORKS } from "@/data/catalog";
import { hasWebGL } from "@/lib/webgl";
import { SceneBoundary } from "@/components/exhibition/SceneBoundary";
import { HubFallback } from "./HubFallback";
import styles from "./HubShell.module.css";

const HubCanvas = dynamic(() => import("./scene/HubCanvas"), {
  ssr: false,
  loading: () => null,
});

/* -------------------------------------------------------------------------- */
/* Iconos                                                                      */
/* -------------------------------------------------------------------------- */

function RotateIcon({ direction }: { readonly direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true" focusable="false">
      <path
        d={direction === "left" ? "M5.5 9.5A7.5 7.5 0 1 1 7 17" : "M18.5 9.5A7.5 7.5 0 1 0 17 17"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d={direction === "left" ? "M4 4.5v5.2h5.2" : "M20 4.5v5.2h-5.2"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EnterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true" focusable="false">
      <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true" focusable="false">
      <path d="M19 12H5M10.5 6.5 5 12l5.5 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShuffleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M3.5 7.5h3.2c4.6 0 5.6 9 10.2 9h3.6M3.5 16.5h3.2c1.4 0 2.5-.8 3.4-2M14 9.5c.9-1.2 1.9-2 3-2h3.5M17.5 4.5l3 3-3 3M17.5 13.5l3 3-3 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowUpRight() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true" focusable="false">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Ayudantes                                                                   */
/* -------------------------------------------------------------------------- */

type GlState = "ok" | "failed" | "static";

const CARDS: readonly number[] = [0, 1, 2, 3];



/** Etiqueta breve de una puerta en el atrio (para brújula y panel). */
function doorLabelFor(door: HubDoor): string {
  if (door.slot === 0) return "Mi galería";
  if (door.slot === 3) return "Buscar";
  return door.theme.name;
}

function facingDoorName(door: HubDoor): string {
  if (door.slot === 3) return "Buscar";
  return doorLabelFor(door);
}

function ArtworkLabel({work, className, atmosphere, style}: {
  readonly work: Artwork; readonly className: string; readonly atmosphere: string; readonly style?: CSSProperties;
}) {
  return <article className={className} data-atmosphere={atmosphere} style={style} aria-label={`Ficha de ${work.title}`} data-hub-ui>
    <h2 className={styles.labelTitle}>{work.title}</h2>
    <p className={styles.labelArtist}>{work.artist} <span>· {work.date}</span></p>
    <p className={styles.labelMeta}>{work.medium} · {work.accessionNumber}</p>
    <p className={styles.labelMeta}>{work.museum} · CC0</p>
    <a className={styles.labelLink} href={work.source} target="_blank" rel="noopener noreferrer">Ficha del museo <ArrowUpRight /></a>
  </article>;
}

function countLabel(count: number): string {
  return count === 1 ? "1 obra" : `${count} obras`;
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                       */
/* -------------------------------------------------------------------------- */

export function HubShell() {
  const [booted, setBooted] = useState(false);
  const [glState, setGlState] = useState<GlState>("ok");
  const [sceneReady, setSceneReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phase, setPhase] = useState<HubPhase>("intro");
  const [heading, setHeading] = useState<Heading>(0);
  const [station, setStation] = useState(0);
  const [settledStation, setSettledStation] = useState(0);
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const [viewport, setViewport] = useState({width: 1366, height: 768});
  const onStationSettled = useCallback((value: number) => setSettledStation(value), []);
  const stationRef = useRef(0);
  const lastWheel = useRef(0);
  const [activeSlot, setActiveSlot] = useState<DoorSlot | null>(null);
  const [discoverySeed, setDiscoverySeed] = useState(0);
  const [pinnedSeed, setPinnedSeed] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [demoChoice, setDemoChoice] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [searchPage,setSearchPage]=useState(1);
  const [searchRevision,setSearchRevision]=useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [personalTheme, setPersonalTheme] = useState<HubTheme>(EMPTY_PERSONAL_THEME);
  const [personalTitle, setPersonalTitle] = useState<string | null>(null);
  const [personalSource, setPersonalSource] = useState<"loading" | "guest" | "remote" | "error">("loading");

  const phaseRef = useRef<HubPhase>("intro");
  const headingRef = useRef<Heading>(0);
  const activeSlotRef = useRef<DoorSlot | null>(null);
  const doorsRef = useRef<readonly HubDoor[]>([]);
  const reducedMotionRef = useRef(false);
  const glStateRef = useRef<GlState>("ok");
  const stageRef = useRef<HTMLElement>(null);
  const listToggleRef = useRef<HTMLButtonElement>(null);
  const panelScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !booted) return;
    const resize = () => setViewport({width: stage.clientWidth, height: stage.clientHeight});
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [booted]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [rotating, setRotating] = useState(false);
  const rotatingRef = useRef(false);
  const finishTurn = useCallback(() => { rotatingRef.current = false; setRotating(false); }, []);
  const previousFocusPhase = useRef<HubPhase>("intro");

  const museumSearch=useMuseumResults(appliedQuery,searchPage,"all",activeSlot===3,searchRevision);
  const loadingSearchRef=useRef(false);
  loadingSearchRef.current=museumSearch.loading;
  const doors = useMemo(
    () => buildHubDoors(discoverySeed, appliedQuery, museumSearch.data.works, personalTheme),
    [appliedQuery, discoverySeed, museumSearch.data.works, personalTheme],
  );

  phaseRef.current = phase;
  headingRef.current = heading;
  stationRef.current = station;
  activeSlotRef.current = activeSlot;
  doorsRef.current = doors;
  reducedMotionRef.current = reducedMotion;
  glStateRef.current = glState;

  const commitPhase = useCallback((next: HubPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const commitHeading = useCallback((next: Heading) => {
    headingRef.current = next;
    setHeading(next);
  }, []);

  /* ----- Arranque en cliente: WebGL, movimiento reducido y URL ----- */

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get("semilla");
    const pinned = seedParam !== null && /^\d+$/.test(seedParam) && Number.isSafeInteger(Number(seedParam)) && Number(seedParam) <= 0xffffffff;
    const parsedSeed = pinned ? Number(seedParam) >>> 0 : dailyDiscoverySeed(new Date());
    const demo = params.get("demo") === "1";
    setDemoMode(demo);
    setPinnedSeed(pinned || demo);
    const query = (params.get("q") ?? "").slice(0, 80);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const preferStatic = params.get("vista") === "estatica";
    const webgl = !preferStatic && hasWebGL();
    const mode = resolveRenderMode(webgl, preferStatic);
    const nextGl: GlState = mode === "3d" ? "ok" : preferStatic ? "static" : "failed";

    const preview = isStudioPreviewSearch(window.location.search);
    setDiscoverySeed(parsedSeed);
    setSearchDraft(query);
    setAppliedQuery(query.trim());
    setReducedMotion(reduce);
    reducedMotionRef.current = reduce;
    setGlState(nextGl);
    glStateRef.current = nextGl;
    const startPhase: HubPhase = preview ? "corridor" : "intro";
    if (preview) {
      headingRef.current = 0;
      activeSlotRef.current = 0;
      stationRef.current = 0;
      setHeading(0);
      setActiveSlot(0);
      setStation(0);
      setSettledStation(0);
    }
    phaseRef.current = startPhase;
    setPhase(startPhase);
    // Public discovery never waits on authentication; preview waits for its own draft.
    if (!preview) setBooted(true);

    // Account lookup runs before any guest state is applied. Only an
    // unconfigured service or a verified absence of session may use the
    // local guest draft; any failure fails closed to the white empty
    // gallery (no guest draft, no other account's remote draft). Private
    // ids/titles never enter the URL — only the existing mi-galeria flag.
    let cancelled = false;
    void (async () => {
      const applyGuest = () => {
        let storedDraft: StudioDraft | null = null;
        let guestIdentity: string | undefined;
        try {
          storedDraft = readStudioDraft(window.localStorage).draft;
          guestIdentity = readOrCreateLocalGalleryIdentity(window.localStorage) ?? undefined;
        } catch {
          storedDraft = null;
        }
        const nextPersonalTheme = storedDraft
          ? buildStudioPersonalTheme(storedDraft, guestIdentity)
          : EMPTY_PERSONAL_THEME;
        setPersonalTheme(nextPersonalTheme);
        setPersonalTitle(storedDraft?.title ?? null);
        setPersonalSource("guest");
      };
      try {
        const session = await fetchStudioSession();
        if (cancelled) return;
        if (!session.configured || !session.userId) {
          applyGuest();
        } else {
          const remote = await fetchRemoteStudioDraft(session.userId);
          if (cancelled) return;
          if (remote.userId !== session.userId) throw new Error("Studio scope mismatch");
          if (remote.draft) {
            const remoteDraft = remoteDraftToStudioDraft(remote.draft);
            setPersonalTheme(buildStudioPersonalTheme(remoteDraft, remote.draft.galleryIdentity));
            setPersonalTitle(remoteDraft.title);
          } else {
            setPersonalTheme(buildStudioPersonalTheme({ workKeys: [] }, session.userId));
            setPersonalTitle(null);
          }
          setPersonalSource("remote");
        }
      } catch {
        if (cancelled) return;
        setPersonalTheme(EMPTY_PERSONAL_THEME);
        setPersonalTitle(null);
        setPersonalSource("error");
      }
      if (!cancelled) setBooted(true);
    })();
    const invalidate = (event: StorageEvent) => {
      if (event.key !== STUDIO_AUTH_CHANGE_KEY) return;
      cancelled = true;
      setPersonalTheme(EMPTY_PERSONAL_THEME);
      setPersonalTitle(null);
      window.location.reload();
    };
    window.addEventListener("storage", invalidate);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", invalidate);
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      setReducedMotion(event.matches);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  /* ----- URL compartible (semilla y búsqueda; sin persistencia) ----- */

  useEffect(() => {
    if (!booted) return;
    const url = new URL(window.location.href);
    if(demoMode) url.searchParams.set("demo","1"); else url.searchParams.delete("demo");
    if (pinnedSeed) url.searchParams.set("semilla", String(discoverySeed));
    else url.searchParams.delete("semilla");
    if (appliedQuery) url.searchParams.set("q", appliedQuery);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [appliedQuery, booted, discoverySeed, pinnedSeed, demoMode]);

  // Change the discovery pair at the next local day, never while a visitor is inside a corridor.
  useEffect(() => {
    if (!booted || pinnedSeed || (phase !== "intro" && phase !== "room")) return;
    const refresh = () => {
      if (phaseRef.current === "intro" || phaseRef.current === "room") setDiscoverySeed(dailyDiscoverySeed(new Date()));
    };
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", refresh); };
  }, [booted, pinnedSeed, phase]);

  /* ----- Acciones ----- */

  const finishIntro = useCallback(() => {
    const current = phaseRef.current;
    const next = beginIntro(current, reducedMotionRef.current, glStateRef.current === "ok");
    if (next !== current) commitPhase(next);
  }, [commitPhase]);

  const faceSlot = useCallback(
    (slot: number) => {
      if (phaseRef.current !== "room") return;
      const next = normalizeHeading(slot);
      if (next === headingRef.current) return;
      if (!reducedMotionRef.current && glStateRef.current === "ok") {
        if (rotatingRef.current) return;
        rotatingRef.current = true;
        setRotating(true);
      }
      commitHeading(next);
    },
    [commitHeading],
  );

  const rotate = useCallback(
    (delta: -1 | 1) => {
      if (phaseRef.current !== "room") return;
      if (!reducedMotionRef.current && glStateRef.current === "ok") {
        if (rotatingRef.current) return;
        rotatingRef.current = true;
        setRotating(true);
      }
      commitHeading(normalizeHeading(headingRef.current + delta));
    },
    [commitHeading],
  );

  const selectStation = useCallback((value: number) => {
    if (phaseRef.current !== "corridor" || activeSlotRef.current === null || (activeSlotRef.current===3&&loadingSearchRef.current)) return;
    const door = doorsRef.current[activeSlotRef.current];
    if (!door) return;
    const next = clampStation(value, getThemeWorks(door.theme).length);
    if (next !== stationRef.current) {
      setSettledStation(0);
      setMobileListOpen(false);
      if (window.matchMedia("(max-width: 900px), (max-aspect-ratio: 23/20)").matches &&
          document.activeElement?.closest("[data-work-row]")) {
        requestAnimationFrame(() => listToggleRef.current?.focus({preventScroll:true}));
      }
    }
    stationRef.current = next;
    setStation(next);
  }, []);
  const stepStation = useCallback((delta: number) => selectStation(stationRef.current + delta), [selectStation]);
  const resetStation = useCallback(() => {stationRef.current = 0; setStation(0); setSettledStation(0); setMobileListOpen(false);}, []);

  const applySearch = useCallback((raw: string) => {
    const clean = raw.slice(0, 80);
    resetStation();
    setSearchDraft(clean);
    setSearchPage(1);
    setSearchRevision(r=>r+1);
    setAppliedQuery(clean.trim());
  }, [resetStation]);

  const enterSlot = useCallback(
    (slot: DoorSlot) => {
      if (phaseRef.current !== "room" || rotatingRef.current) return;
      resetStation();
      const target = normalizeHeading(slot);
      if (target === 3) applySearch(searchDraft);
      if (target !== headingRef.current) commitHeading(target);
      setActiveSlot(target);
      activeSlotRef.current = target;
      const instant = reducedMotionRef.current || glStateRef.current !== "ok";
      if (instant) {
        commitPhase("corridor");
      } else {
        commitPhase("entering");
      }
    },
    [applySearch, commitHeading, commitPhase, resetStation, searchDraft],
  );

  const chooseDemoTheme = useCallback((id:string) => {
    if(phaseRef.current!=="room" || rotatingRef.current) return;
    const seed=demoSeedForTheme(id);
    if(seed===null)return;
    setDiscoverySeed(seed);
    setDemoMode(true);
    setPinnedSeed(true);
    enterSlot(1);
  },[enterSlot]);
  const toggleDemoMode=useCallback(()=>{
    if(phaseRef.current!=="room" || rotatingRef.current)return;
    if(demoMode){setDemoMode(false);setDemoChoice("");setPinnedSeed(false);setDiscoverySeed(dailyDiscoverySeed(new Date()));}
    else {setDemoMode(true);setPinnedSeed(true);}
  },[demoMode]);
  const enterFacing = useCallback(() => {
    enterSlot(headingRef.current);
  }, [enterSlot]);

  const returnToRoom = useCallback(() => {
    if (phaseRef.current !== "corridor") return;
    const instant = reducedMotionRef.current || glStateRef.current !== "ok";
    if (instant) {
      setActiveSlot(null);
      activeSlotRef.current = null;
      commitPhase("room");
    } else {
      commitPhase("leaving");
    }
  }, [commitPhase]);

  const reshuffle = useCallback(() => {
    if (phaseRef.current !== "room" || rotatingRef.current) return;
    resetStation();
    setDiscoverySeed((current) => nextDiscoverySeed(current || 0x1a2b3c4d));
  }, [resetStation]);

  const submitDockSearch = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      enterSlot(3);
    },
    [enterSlot],
  );

  const submitPanelSearch = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      applySearch(searchDraft);
    },
    [applySearch, searchDraft],
  );

  const pickSearchChip = useCallback(
    (query: string) => {
      applySearch(query);
    },
    [applySearch],
  );

  /* ----- Callbacks de la escena ----- */

  const handleSelectSlot = useCallback(
    (slot: DoorSlot) => {
      if (phaseRef.current === "room") enterSlot(slot);
    },
    [enterSlot],
  );

  const handleIntroDone = useCallback(() => {
    const current = phaseRef.current;
    const next = completeRise(current);
    if (next !== current) commitPhase(next);
  }, [commitPhase]);

  const handleArrive = useCallback(() => {
    const current = phaseRef.current;
    if (current === "entering") {
      commitPhase("corridor");
    } else if (current === "leaving") {
      setActiveSlot(null);
      activeSlotRef.current = null;
      commitPhase("room");
    }
  }, [commitPhase]);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  const handleSceneFailure = useCallback(() => {
    setSceneReady(false);
    finishTurn();
    glStateRef.current = "failed";
    setGlState("failed");
    const current = phaseRef.current;
    if (current === "leaving") {
      setActiveSlot(null);
      activeSlotRef.current = null;
    }
    commitPhase(recoverPhaseAfterContextLoss(current));
  }, [commitPhase, finishTurn]);

  /* ----- Teclado ----- */

  useEffect(() => {
    if (!booted) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const editing =
        Boolean(target?.isContentEditable) || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (event.key === "Escape" && phaseRef.current === "corridor") {
        event.preventDefault(); returnToRoom(); return;
      }
      if (editing) return;

      const interactive = tag === "BUTTON" || tag === "A" || Boolean(target?.closest?.("button, a, [role='button']"));
      const currentPhase = phaseRef.current;

      // The native button handles Enter/Space; no global key dismisses the intro.
      if (currentPhase === "intro" || currentPhase === "rising") return;

      if (currentPhase === "room") {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          rotate(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          rotate(1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          enterFacing();
        } else if (event.key === "Enter" || event.key === " ") {
          if (interactive || event.repeat) return;
          event.preventDefault();
          enterFacing();
        }
        return;
      }

      if (currentPhase === "corridor" && allowsStationShortcut(interactive, Boolean(target?.closest?.("[data-hub-ui]")), Boolean(target?.matches?.("[data-hub-corridor-title]")))) {
        if (["ArrowRight", "ArrowUp", "PageDown"].includes(event.key)) {event.preventDefault(); stepStation(1);}
        else if (["ArrowLeft", "ArrowDown", "PageUp"].includes(event.key)) {event.preventDefault(); stepStation(-1);}
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [booted, enterFacing, returnToRoom, rotate, stepStation]);

  /* ----- Gesto táctil sobre la escena (deslizar para girar / entrar / volver) ----- */

  const onStageTouchStart = useCallback((event: TouchEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.("button, a, input, form, aside, nav, header, [data-hub-ui]")) {
      touchStart.current = null;
      return;
    }
    touchStart.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, []);

  const onStageTouchEnd = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      const start = touchStart.current;
      touchStart.current = null;
      if (!start) return;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.abs(dx) < 44 && Math.abs(dy) < 44) return;
      const current = phaseRef.current;
      if (current === "room") {
        if (Math.abs(dx) > Math.abs(dy)) rotate(dx < 0 ? 1 : -1);
        else if (dy < 0) enterFacing();
      } else if (current === "corridor") {
        stepStation(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1));
      }
    },
    [enterFacing, rotate, stepStation],
  );

  const onStageWheel = useCallback((event: WheelEvent<HTMLElement>) => {
    if (phaseRef.current !== "corridor" || (event.target as HTMLElement)?.closest?.("[data-hub-ui]")) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const now = performance.now();
    if (Math.abs(delta) > 18 && now - lastWheel.current > 850) {lastWheel.current = now; stepStation(delta > 0 ? 1 : -1);}
  }, [stepStation]);

  const announcedDoor = facingDoorName(doors[heading]);
  /* ----- Anuncios para lector de pantalla ----- */

  useEffect(() => {
    if (!booted) return;
    if (phase === "intro") {
      setAnnouncement("El Atrio. Introducción: mirando al lucernario.");
      return;
    }
    if (phase === "rising") {
      setAnnouncement("Incorporándote en el Atrio.");
      return;
    }
    if (phase === "room") {
      const card = headingInfo(heading).cardinal;
      const door = doorsRef.current[heading];
      setAnnouncement(`Estás en el Atrio, mirando al ${card}. Puerta: ${door ? facingDoorName(door) : ""}.`);
    } else if (phase === "entering") {
      const slot = activeSlot ?? heading;
      const door = doorsRef.current[slot];
      setAnnouncement(`Entrando en ${door ? facingDoorName(door) : "el pasaje"}.`);
    } else if (phase === "leaving") {
      setAnnouncement("Volviendo al Atrio.");
    }
    // `doorsRef` se lee a propósito para no anunciar dos veces al barajar o buscar.
  }, [activeSlot, booted, heading, phase, announcedDoor]);

  useEffect(() => {
    if (!booted || phase !== "corridor" || activeSlot === null) return;
    const door = doors[activeSlot];
    if (!door) return;
    const works = getThemeWorks(door.theme);
    const card = headingInfo(activeSlot).cardinal;
    if (works.length === 0) {
      setAnnouncement(
        door.slot === 0
          ? `Pasaje ${card}, ${door.theme.name}. Galería en blanco, sin obras.`
          : `Pasaje ${card}, ${door.theme.name}. Sin resultados para la búsqueda.`,
      );
    } else if (station > 0 && works[station-1]) {
      setAnnouncement(`Obra ${station} de ${works.length}: ${works[station-1].title}, ${works[station-1].artist}.`);
    } else {
      const first = works[0];
      setAnnouncement(
        `Pasaje ${card}, ${door.theme.name}. ${countLabel(works.length)}: ${works
          .map((work) => work.title)
          .join("; ")}${first ? "." : "."}`,
      );
    }
  }, [activeSlot, appliedQuery, booted, discoverySeed, doors, phase, station]);

  useEffect(() => {
    const previous = previousFocusPhase.current;
    previousFocusPhase.current = phase;
    if (phase === "corridor" && previous !== "corridor") {
      stageRef.current?.querySelector<HTMLElement>('[data-hub-corridor-title]')?.focus({preventScroll:true});
    } else if (phase === "room" && (previous === "leaving" || previous === "corridor" || previous === "intro" || previous === "rising")) {
      stageRef.current?.querySelector<HTMLElement>('[data-hub-enter]')?.focus({preventScroll:true});
    }
  }, [phase]);

  /* ----- Derivados de render ----- */

  const facingDoor = doors[heading];
  const activeDoor = activeSlot !== null ? doors[activeSlot] : null;
  const activeTheme = activeDoor?.theme ?? null;
  const activeWorks = useMemo(() => (activeTheme ? getThemeWorks(activeTheme) : []), [activeTheme]);
  const selectedWork = station > 0 ? activeWorks[station-1] : undefined;
  const visibleWork = selectedWork && (glState !== "ok" || reducedMotion || station === settledStation) ? selectedWork : undefined;
  const labelAnchor = getStationLabelAnchor(activeWorks, viewport, station);
  useEffect(() => {
    if (station < 1 || phase !== "corridor") return;
    const panel = panelScrollRef.current;
    if (panel && !mobileListOpen && window.matchMedia("(max-width: 900px), (max-aspect-ratio: 23/20)").matches) { panel.scrollTop = 0; return; }
    const row = panel?.querySelector<HTMLElement>('[data-active="true"][data-work-row]');
    if (!panel || !row || !row.offsetHeight) return;
    const box = panel.getBoundingClientRect(), item = row.getBoundingClientRect();
    if (item.top < box.top) panel.scrollTop += item.top - box.top;
    else if (item.bottom > box.bottom) panel.scrollTop += item.bottom - box.bottom;
  }, [station, phase, mobileListOpen, settledStation]);
  const accentTheme = phase === "corridor" && activeDoor ? activeDoor.theme : facingDoor.theme;

  const gridStyle = {
    "--hub-accent": accentTheme.palette.ui,
    "--hub-accent-ink": accentTheme.palette.uiInk,
    "--hub-panel-tint": accentTheme.palette.haze,
  } as CSSProperties;

  const introVisible = booted && phase === "intro";
  const inRoom = phase === "room";
  const inCorridor = phase === "corridor" && activeDoor !== null && activeTheme !== null;
  const travelling = phase === "rising" || phase === "entering" || phase === "leaving";
  const loaderHidden = glState !== "ok" || sceneReady;

  /* ----- Pantalla de arranque ----- */

  if (!booted) {
    return (
      <main id="contenido" className={styles.boot} data-testid="hub-boot">
        <BrandMark className={styles.bootBrand} />
        <span className={styles.bootArch} aria-hidden="true" />
        <p className={styles.bootText} role="status">
          Abriendo el Atrio.
        </p>
      </main>
    );
  }

  const facingCardinal = headingInfo(heading).cardinal;

  return (
    <main
      id="contenido"
      ref={stageRef}
      className={styles.hub}
      style={gridStyle}
      data-testid="hub"
      data-phase={phase}
      data-heading={heading}
      data-station={station}
      data-gl={glState}
      data-surface={glState === "ok" ? "3d" : "static"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      aria-label="El Atrio de FRAME, cruce de cuatro galerías"
      aria-busy={travelling ? "true" : "false"}
      onTouchStart={onStageTouchStart}
      onTouchEnd={onStageTouchEnd}
      onTouchCancel={() => { touchStart.current = null; }}
      onWheel={onStageWheel}
    >
      <h1 className="sr-only">El Atrio de FRAME: cruce de cuatro galerías</h1>

      {/* Escena 3D o vista estática equivalente sin WebGL */}
      {glState === "ok" ? (
        <div className={styles.stage} aria-hidden="true">
          <SceneBoundary onError={handleSceneFailure}>
            <HubCanvas
              phase={phase}
              heading={heading}
              station={station}
              doors={doors}
              reducedMotion={reducedMotion}
              onIntroDone={handleIntroDone}
              onTurnDone={finishTurn}
              onArrive={handleArrive}
                onStationSettled={onStationSettled}
              onSelectSlot={handleSelectSlot}
              onReady={handleSceneReady}
              onFailure={handleSceneFailure}
            />
          </SceneBoundary>
        </div>
      ) : (
        <div className={styles.stage}>
          <HubFallback phase={phase} heading={heading} station={station} doors={doors} activeSlot={activeSlot} onSelectSlot={handleSelectSlot} />
        </div>
      )}

      <div className={styles.veil} data-hidden={loaderHidden} aria-hidden="true">
        <span className={styles.veilArch} />
        <p className={styles.veilText}>Encendiendo la luz del atrio</p>
      </div>

      <div
        className={introVisible ? `${styles.scrim} ${styles.scrimIntro}` : inCorridor ? `${styles.scrim} ${styles.scrimCorridor}` : styles.scrim}
        aria-hidden="true"
      />

      {/* Cabecera */}
      <header className={styles.topbar}>
        <BrandMark className={styles.brand} dotClassName={styles.brandDot} />
        <nav className={styles.topLinks} aria-label="Enlaces de FRAME">
          <Link href="/catalog" className={styles.topLink}>Catálogo</Link>
          <Link href="/studio" className={styles.topLink}>Estudio</Link>
        </nav>
      </header>

      {/* Brújula de las cuatro puertas */}
      {inRoom ? (
        <nav className={styles.compass} aria-label="Cuatro puertas del Atrio" data-hub-ui>
          {CARDS.map((slot) => {
            const info = HUB_SLOTS[slot];
            const door = doors[slot];
            const label = doorLabelFor(door);
            const active = slot === heading;
            return (
              <button
                key={slot}
                type="button"
                className={styles.compassBtn}
                data-active={active ? "true" : "false"}
                aria-current={active ? "true" : undefined}
                aria-label={`Mirar al ${info.cardinal}: ${label}`}
                disabled={rotating}
                onClick={() => faceSlot(slot)}
              >
                <span className={styles.compassShort} aria-hidden="true">
                  {headingInfo(slot).short}
                </span>
                <span className={styles.compassName} aria-hidden="true">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      ) : null}

      {/* Introducción: pausa bajo el lucernario */}
      {introVisible ? (
        <section className={styles.intro} aria-label="Introducción del Atrio">
          <p className={`kicker ${styles.introKicker}`}>FRAME · El Atrio</p>
          <p className={styles.introTitle}>
            Una pausa <em>bajo el lucernario.</em>
          </p>
          <p className={styles.introText}>
            Cuatro caminos nacen bajo la luz del lucernario. Cada uno guarda una manera distinta de mirar. Cuando estés listo, incorpórate y descubre Mi galería.
          </p>
          <button type="button" className={styles.introBtn} onClick={finishIntro} data-hub-ui>
            Entrar ahora
            <span aria-hidden="true">→</span>
          </button>
        </section>
      ) : null}

      {/* Nota de modo estático */}
      {glState !== "ok" && !introVisible ? (
        <p className={styles.modeNote} role="status">
          Vista estática · {glState === "static" ? "Modo elegido" : "Sin WebGL"}
        </p>
      ) : null}

      {/* Estado de viaje */}
      {travelling ? (
        <p className={styles.travelNote} role="status" aria-live="off">
          {phase === "rising"
            ? "Incorporándote en el Atrio…"
            : phase === "entering"
              ? `Cruzando el arco hacia ${activeDoor ? facingDoorName(activeDoor) : "el pasaje"}…`
              : "Volviendo al Atrio…"}
        </p>
      ) : null}

      {/* The visitor pauses at the threshold before choosing a work. */}
      {inCorridor && station === 0 && activeDoor && activeTheme ? (
        <div className={styles.corridorReveal} aria-hidden="true">
          <span className={styles.corridorRevealPlace}>Pasaje {headingInfo(activeDoor.slot).cardinal}</span>
          <p className={styles.corridorRevealTitle}>{activeTheme.name}</p>
          <span className={styles.corridorRevealRule} />
        </div>
      ) : null}

      {inCorridor && visibleWork && activeTheme && labelAnchor ? (
        <ArtworkLabel key={visibleWork.id} work={visibleWork} atmosphere={activeTheme.atmosphere ?? "neutral"}
          className={`${styles.wallLabel} ${styles.artLabel}`}
          style={{"--label-x": `${labelAnchor.x}px`, "--label-y": `${labelAnchor.y}px`} as CSSProperties} />
      ) : null}

      {/* Panel del pasaje */}
      {inCorridor && activeDoor && activeTheme ? (
        <aside className={styles.panel} data-atmosphere={activeTheme.atmosphere ?? "neutral"} data-has-station={station > 0} data-list-open={mobileListOpen} aria-label={`Pasaje ${headingInfo(activeDoor.slot).cardinal}: ${activeTheme.name}`} data-hub-ui>
          <div className={styles.panelScroll} ref={panelScrollRef}>
            {station > 0 && <>
              {visibleWork && <ArtworkLabel key={visibleWork.id} work={visibleWork} atmosphere={activeTheme.atmosphere ?? "neutral"} className={`${styles.mobileLabel} ${styles.artLabel}`} />}
              <button ref={listToggleRef} className={styles.mobileListToggle} type="button" aria-expanded={mobileListOpen} aria-controls="hub-works-list" onClick={()=>setMobileListOpen(open=>!open)}>
                {mobileListOpen ? "Ocultar obras" : `Ver las ${activeWorks.length} obras`} <span aria-hidden="true">{mobileListOpen ? "−" : "+"}</span>
              </button>
            </>}
            <header className={styles.panelHead}>
              <h2 className={styles.panelTitle} tabIndex={-1} data-hub-corridor-title>{activeTheme.name}</h2>
              <p className={styles.panelDoor}>
                Puerta {headingInfo(activeDoor.slot).cardinal} · {activeDoor.slot === 0 ? "Galería personal" : activeDoor.slot === 3 ? "Búsqueda personalizada" : "Descubrimiento de hoy"}
              </p>
              <p className={styles.panelText}>{activeTheme.description}</p>
            </header>

            {activeDoor.slot === 0 ? (
              <div className={styles.demoBox}>
                <p className={styles.demoTag}>
                  {personalSource === "error"
                    ? "Mi galería · Error"
                    : personalTitle
                      ? personalSource === "remote" ? "Mi galería · Tu cuenta" : "Borrador local"
                      : "Galería en blanco"}
                </p>
                <p className={styles.demoText} role={personalSource === "error" ? "status" : undefined}>
                  {personalSource === "error"
                    ? "No se pudo cargar tu galería. No se muestra ningún borrador local ni de otra cuenta."
                    : personalTitle
                      ? personalSource === "remote"
                        ? `«${personalTitle}» vive en tu cuenta. ${countLabel(activeWorks.length)} en el orden guardado.`
                        : `«${personalTitle}» vive solo en este navegador. ${countLabel(activeWorks.length)} en el orden de tu borrador.`
                      : "El pasillo espera sin obras, con la arquitectura neutra. Lo que compongas en el Estudio tomará forma aquí."}
                </p>
                <div className={styles.demoLinks}>
                  <Link href="/studio" className={styles.primaryLink}>
                    {personalTitle ? "Volver al estudio" : "Abrir el estudio"} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            ) : null}

            {activeDoor.slot === 3 ? (
              <div className={styles.searchBox}>
                <form className={styles.searchForm} role="search" onSubmit={submitPanelSearch}>
                  <label htmlFor="hub-search-panel" className={styles.searchLabel}>
                    Buscar en los museos
                  </label>
                  <div className={styles.searchRow}>
                    <input
                      id="hub-search-panel"
                      className={styles.searchInput}
                      type="search"
                      inputMode="search"
                      autoComplete="off"
                      maxLength={80}
                      placeholder="Título, artista o tema…"
                      value={searchDraft}
                      onChange={(event) => setSearchDraft(event.target.value)}
                    />
                    <button type="submit" className={styles.searchSubmit}>
                      Buscar
                    </button>
                  </div>
                </form>
                <div className={styles.chips} aria-label="Búsquedas sugeridas">
                  {SEARCH_CHIPS.map((chip) => {
                    const active = normalizeText(appliedQuery) === normalizeText(chip.query);
                    return (
                      <button
                        key={chip.query}
                        type="button"
                        className={styles.chip}
                        data-active={active ? "true" : "false"}
                        aria-pressed={active}
                        onClick={() => pickSearchChip(chip.query)}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
                <p className={styles.searchScope}>
                  {museumSearch.loading?"Consultando The Met y Cleveland…":museumSearch.data.source==="museum"?"Obras verificadas de las fuentes de museo disponibles.":`${CATALOG_WORKS.length} obras verificadas disponibles sin conexión.`}
                </p>
                {!museumSearch.loading&&museumSearch.data.unavailable.length>0&&<p className={styles.searchScope} role="status">No se recuperaron todas las obras de una fuente; mostramos las verificadas.</p>}
                <nav className={styles.catalogPager} aria-label="Páginas de resultados">
                  <button type="button" disabled={searchPage===1||museumSearch.loading} onClick={()=>{resetStation();setSearchPage(p=>p-1);}}>← Anterior</button>
                  <span>Página {searchPage}</span>
                  <button type="button" disabled={!museumSearch.data.hasMore||museumSearch.loading||searchPage>=20} onClick={()=>{resetStation();setSearchPage(p=>p+1);}}>Siguiente →</button>
                </nav>
              </div>
            ) : null}

            {(activeDoor.slot === 3 || activeDoor.slot === 0) && activeWorks.length === 0 ? (
              <div className={styles.emptyState} role="status">
                <p className={styles.emptyTitle}>{activeDoor.slot === 0 ? "Galería en blanco" : "Sin coincidencias"}</p>
                <p className={styles.emptyText}>
                  {activeDoor.slot === 0
                    ? "Ninguna obra habita todavía este pasaje. Su luz permanece neutra y serena."
                    : `${museumSearch.loading?"Buscando obras en los museos…":`Ninguna obra de esta página coincide con «${appliedQuery || "tu búsqueda"}».`} Prueba con un artista, una categoría, una palabra más breve o la página siguiente.`}
                </p>
              </div>
            ) : (
              <section id="hub-works-list" className={styles.works} aria-label="Obras de este pasaje">
                <p className={styles.worksHead}>{countLabel(activeWorks.length)} en este pasaje</p>
                <p className={styles.stationHint}>Cada crujía contiene una obra. Explora el pasaje con la rueda, un gesto o los controles.</p>
                <ol className={styles.workList}>
                  {activeWorks.map((work, index) => (
                    <li key={work.id} className={styles.workItem} data-active={station === index + 1 ? "true" : undefined}>
                      <button type="button" className={styles.workRow} data-work-row data-active={station === index + 1 ? "true" : undefined}
                        disabled={activeDoor.slot===3&&museumSearch.loading} aria-current={station === index + 1 ? "true" : undefined}
                        aria-label={`Ver obra ${index + 1}: ${work.title}, ${work.artist}`} onClick={() => selectStation(index + 1)}>
                        <span className={styles.workThumb}><img src={work.image} width={work.imageWidth} height={work.imageHeight} alt="" loading="lazy" decoding="async" /></span>
                        <span className={styles.workBody}>
                          <span className={styles.workTitle}>{work.title}</span>
                          <span className={styles.workArtist}>{work.artist}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {activeWorks.length > 0 && <nav className={styles.stationNav} aria-label="Recorrido por obras" data-hub-ui>
            <button type="button" className={styles.stationBtn} onClick={() => stepStation(-1)} disabled={station === 0 || (activeDoor.slot===3&&museumSearch.loading)} aria-label="Obra anterior">← Anterior</button>
            <span role="status" className={styles.stationCounter}>{station === 0 ? "Vista del pasaje" : `${station} / ${activeWorks.length}`}</span>
            <button type="button" className={styles.stationBtn} onClick={() => stepStation(1)} disabled={station >= activeWorks.length || (activeDoor.slot===3&&museumSearch.loading)} aria-label="Siguiente obra">{station === 0 ? "Primera obra" : "Siguiente"} →</button>
          </nav>}
          <footer className={styles.panelFoot}>
            <button type="button" className={styles.backBtn} onClick={returnToRoom}>
              <BackIcon />
              Volver al atrio <kbd className={styles.kbd}>Esc</kbd>
            </button>
          </footer>
        </aside>
      ) : null}

      {/* Dock de navegación del patio */}
      {inRoom ? (
        <section className={styles.dock} aria-label="Controles del Atrio" data-hub-ui>
          <div className={styles.dockTop}>
            <p className={styles.dockFacing}>
              <span className={styles.dockKicker}>Mirando al {facingCardinal}</span>
              <strong className={styles.dockDoor}>{facingDoorName(facingDoor)}</strong>
            </p>
            {pinnedSeed ? <button type="button" className={styles.shuffleBtn} onClick={reshuffle} disabled={rotating}>
              <ShuffleIcon />
              Barajar · vista de prueba
            </button> : <span className={styles.dockKicker}>Selección de hoy</span>}
          </div>

          <div className={styles.demoPicker} data-hub-ui>
            <button type="button" className={styles.demoToggle} aria-pressed={demoMode} onClick={toggleDemoMode} disabled={rotating}>{demoMode ? "Salir de demo" : "Modo demo"}</button>
            {demoMode && <>
              <select aria-label="Seleccionar pasaje de demostración" value={demoChoice} onChange={event=>setDemoChoice(event.target.value)} disabled={rotating}>
                <option value="" disabled>Elegir un ambiente…</option>
                {DISCOVERY_THEMES.map(theme=><option key={theme.id} value={theme.id}>{theme.name}</option>)}
              </select>
              <button type="button" className={styles.demoVisit} disabled={!demoChoice||rotating} onClick={()=>chooseDemoTheme(demoChoice)}>Visitar</button>
            </>}
          </div>
          {heading === 3 ? (
            <form className={styles.dockSearch} role="search" onSubmit={submitDockSearch}>
              <label htmlFor="hub-search-dock" className="sr-only">
                Buscar obras en los museos
              </label>
              <input
                id="hub-search-dock"
                className={styles.dockInput}
                type="search"
                inputMode="search"
                autoComplete="off"
                maxLength={80}
                placeholder="Título, artista o tema…"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                aria-describedby="hub-search-dock-hint"
              />
              <button type="submit" className={styles.dockSearchBtn} disabled={rotating}>
                Buscar y entrar
              </button>
              <span id="hub-search-dock-hint" className="sr-only">
                Consulta obras verificadas del Met y Cleveland; también hay colección local.
              </span>
            </form>
          ) : null}

          <div className={styles.dockControls}>
            <button
              type="button"
              className={styles.rotateBtn}
              disabled={rotating}
              onClick={() => rotate(-1)}
              aria-label="Girar 90 grados a la izquierda"
              title="Girar a la izquierda (←)"
            >
              <RotateIcon direction="left" />
              <span className={styles.btnText}>Izquierda</span>
            </button>

            <button type="button" className={styles.enterBtn} data-hub-enter disabled={rotating} onClick={enterFacing} title="Entrar (↑ o Intro)">
              <span className={styles.enterText}>
                {heading === 3 ? "Buscar y entrar" : `Entrar en ${facingDoorName(facingDoor)}`}
              </span>
              <EnterIcon />
            </button>

            <button
              type="button"
              className={styles.rotateBtn}
              disabled={rotating}
              onClick={() => rotate(1)}
              aria-label="Girar 90 grados a la derecha"
              title="Girar a la derecha (→)"
            >
              <span className={styles.btnText}>Derecha</span>
              <RotateIcon direction="right" />
            </button>
          </div>

          <p className={styles.dockHint}>
            <kbd>←</kbd> <kbd>→</kbd> girar 90° · <kbd>↑</kbd> o <kbd>Intro</kbd> entrar
            {heading === 3 ? " · escribe tu búsqueda y pulsa Buscar" : ""}
          </p>
        </section>
      ) : null}

      {/* Ayuda y anuncios para tecnologías de apoyo */}
      <p className="sr-only">
        Atrio de cuatro puertas. Usa las flechas izquierda y derecha para girar noventa grados, la
        flecha arriba o Intro para entrar en la puerta que estás mirando, y Escape para volver al
        atrio. En el pasaje usa anterior y siguiente para inspeccionar obras. También puedes usar los botones visibles o deslizar el dedo sobre la escena.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true" data-testid="hub-announcement">
        {announcement}
      </p>
    </main>
  );
}
