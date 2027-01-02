"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
} from "react";
import { CATALOG_WORKS, SEARCH_PAGE_SIZE, catalogKey, searchCatalog } from "@/data/catalog";
import type { Artwork } from "@/data/works";
import type { HubPalette } from "@/data/hubThemes";
import { fitAspect } from "@/data/hubThemes";
import {
  EMPTY_STUDIO_DRAFT,
  STUDIO_MAX_WORKS,
  STUDIO_TITLE_MAX,
  addStudioWork,
  buildStudioPersonalTheme,
  draftsEqual,
  getLocalCatalogKey,
  getLocalCatalogWork,
  moveStudioWork,
  readOrCreateLocalGalleryIdentity,
  readStudioDraft,
  removeStudioWork,
  resolveStudioEntries,
  setStudioTitle,
  titleError,
  validateStudioDraft,
  writeStudioDraft,
  type StudioDraft,
  type StudioStorageRead,
} from "@/data/studioDraft";
import {
  StudioRemoteError,
  fetchRemoteStudioDraft,
  fetchStudioSession,
  STUDIO_AUTH_CHANGE_KEY,
  notifyStudioAuthChange,
  isCurrentStudioRequest,
  postStudioSession,
  remoteDraftToStudioDraft,
  saveRemoteStudioDraft,
  type RemoteStudioDraft,
  type StudioSessionInfo,
} from "@/data/studioRemote";
import { useMuseumResults } from "@/components/catalog/useMuseumResults";
import { pad2 } from "@/lib/format";
import styles from "./StudioShell.module.css";

type Scope = "local" | "museums";

function browserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function HallPreview({
  works,
  palette,
}: {
  readonly works: readonly Artwork[];
  readonly palette: HubPalette;
}) {
  const slots = [
    { cx: 54, cy: 90, maxW: 42, maxH: 54 },
    { cx: 346, cy: 90, maxW: 42, maxH: 54 },
    { cx: 92, cy: 91, maxW: 24, maxH: 34 },
    { cx: 308, cy: 91, maxW: 24, maxH: 34 },
  ] as const;

  return (
    <svg
      className={styles.hallSvg}
      viewBox="0 0 400 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="400" height="180" fill={palette.haze} />
      <polygon points="0,0 400,0 320,44 80,44" fill={palette.ceiling} />
      <polygon points="0,180 400,180 320,136 80,136" fill={palette.floor} />
      <polygon points="0,0 80,44 80,136 0,180" fill={palette.wall} />
      <polygon points="400,0 320,44 320,136 400,180" fill={palette.wall} />
      <rect x="80" y="44" width="240" height="92" fill={palette.haze} />
      <rect x="192" y="44" width="16" height="92" fill={palette.glow} opacity="0.62" />
      <circle cx="200" cy="90" r="42" fill={palette.glow} opacity="0.22" />
      <polygon points="0,152 80,124 80,136 0,180" fill={palette.wallAccent} opacity="0.86" />
      <polygon points="400,152 320,124 320,136 400,180" fill={palette.wallAccent} opacity="0.86" />
      <line x1="0" y1="152" x2="80" y2="124" stroke={palette.frameGold} strokeWidth="2.5" />
      <line x1="400" y1="152" x2="320" y2="124" stroke={palette.frameGold} strokeWidth="2.5" />
      <g fill="none" stroke={palette.trim} opacity="0.72">
        <rect x="80" y="44" width="240" height="92" strokeWidth="3" />
        <rect x="108" y="61" width="184" height="72" strokeWidth="2" />
        <rect x="136" y="78" width="128" height="48" strokeWidth="1.5" opacity="0.7" />
      </g>
      {works.slice(0, 4).map((work, index) => {
        const slot = slots[index];
        const fit = fitAspect(work.imageWidth, work.imageHeight, slot.maxW, slot.maxH);
        return (
          <g key={work.id}>
            <rect
              x={slot.cx - fit.width / 2 - 2.5}
              y={slot.cy - fit.height / 2 - 2.5}
              width={fit.width + 5}
              height={fit.height + 5}
              fill={palette.frame}
              stroke={palette.frameGold}
              strokeWidth="1.4"
            />
            <image
              href={work.image}
              x={slot.cx - fit.width / 2}
              y={slot.cy - fit.height / 2}
              width={fit.width}
              height={fit.height}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        );
      })}
    </svg>
  );
}

type AuthMode = "signin" | "signup";

export function StudioShell() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState<StudioDraft>(EMPTY_STUDIO_DRAFT);
  const [saved, setSaved] = useState<StudioDraft | null>(null);
  const [storageNotice, setStorageNotice] = useState<StudioStorageRead["status"] | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const [account, setAccount] = useState<StudioSessionInfo | null>(null);
  const [accountError, setAccountError] = useState(false);
  const [remoteError, setRemoteError] = useState(false);
  const [remoteRevision, setRemoteRevision] = useState(0);
  const [remoteIdentity, setRemoteIdentity] = useState<string | null>(null);
  const [guestIdentity, setGuestIdentity] = useState<string | null>(null);
  const [guestSavedDraft, setGuestSavedDraft] = useState<StudioDraft | null>(null);
  const [savingRemote, setSavingRemote] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const generationRef = useRef(0);
  const userRef = useRef<string | null>(null);
  const draftRef = useRef<StudioDraft>(EMPTY_STUDIO_DRAFT);
  const remoteRevisionRef = useRef(0);

  const [queryInput, setQueryInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [scope, setScope] = useState<Scope>("local");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    remoteRevisionRef.current = remoteRevision;
  }, [remoteRevision]);

  function resetEditorState() {
    setDraft(EMPTY_STUDIO_DRAFT);
    draftRef.current = EMPTY_STUDIO_DRAFT;
    setSaved(null);
    setRemoteRevision(0);
    remoteRevisionRef.current = 0;
    setRemoteIdentity(null);
    setConflict(false);
    setSaveFailed(false);
    setSavingRemote(false);
  }

  function applyGuestInitial() {
    const result = readStudioDraft(browserStorage());
    setStorageNotice(result.status);
    setGuestSavedDraft(result.draft);
    setGuestIdentity(readOrCreateLocalGalleryIdentity(browserStorage()));
    if (result.draft) {
      setDraft(result.draft);
      draftRef.current = result.draft;
      setSaved(result.draft);
    } else {
      setDraft(EMPTY_STUDIO_DRAFT);
      draftRef.current = EMPTY_STUDIO_DRAFT;
      setSaved(null);
    }
    return result;
  }

  function applyRemoteResponse(draftValue: RemoteStudioDraft | null) {
    if (draftValue) {
      const studioDraft = remoteDraftToStudioDraft(draftValue);
      setDraft(studioDraft);
      draftRef.current = studioDraft;
      setSaved(studioDraft);
      setRemoteRevision(draftValue.revision);
      remoteRevisionRef.current = draftValue.revision;
      setRemoteIdentity(draftValue.galleryIdentity);
    } else {
      setDraft(EMPTY_STUDIO_DRAFT);
      draftRef.current = EMPTY_STUDIO_DRAFT;
      setSaved(null);
      setRemoteRevision(0);
      remoteRevisionRef.current = 0;
      setRemoteIdentity(null);
    }
  }

  async function loadRemoteForUser(
    userId: string,
    generation: number,
    mode: "initial" | "reload",
  ): Promise<boolean> {
    try {
      const remote = await fetchRemoteStudioDraft(userId);
      if (!isCurrentStudioRequest(generationRef.current, generation, userRef.current, userId)) return false;
      applyRemoteResponse(remote.draft);
      setRemoteError(false);
      setConflict(false);
      setSaveFailed(false);
      return true;
    } catch {
      if (!isCurrentStudioRequest(generationRef.current, generation, userRef.current, userId)) return false;
      if (mode === "reload") {
        setConflict(true);
        setAuthNotice({ kind: "error", text: "No se pudo volver a cargar el borrador guardado." });
      } else {
        setRemoteError(true);
      }
      return false;
    }
  }

  useEffect(() => {
    const generation = ++generationRef.current;
    let cancelled = false;
    void (async () => {
      try {
        const session = await fetchStudioSession();
        if (cancelled || generationRef.current !== generation) return;
        userRef.current = session.userId;
        setAccount(session);
        if (session.userId) {
          // Authenticated: never apply the guest draft as the editor draft.
          // Keep only the saved guest draft available for explicit import.
          const guest = readStudioDraft(browserStorage());
          setGuestSavedDraft(guest.draft);
          setStorageNotice(guest.status);
          await loadRemoteForUser(session.userId, generation, "initial");
          if (!cancelled && generationRef.current === generation) setHydrated(true);
        } else {
          applyGuestInitial();
          setHydrated(true);
        }
      } catch {
        if (cancelled || generationRef.current !== generation) return;
        // Fail closed: unknown account state must not fall back to any draft.
        setAccountError(true);
        setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
      generationRef.current += 1;
    };
    // Boot runs once; all account switches go through the auth handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const invalidate = () => {
      generationRef.current += 1;
      userRef.current = null;
      resetEditorState();
      window.location.reload();
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === STUDIO_AUTH_CHANGE_KEY) invalidate();
    };
    window.addEventListener("storage", storageChanged);
    return () => window.removeEventListener("storage", storageChanged);
  }, []);

  const authUserId = account?.userId ?? null;
  const authenticated = Boolean(authUserId);
  const accountLoading = account === null && !accountError;
  const blocked = accountError || remoteError;
  const editBlocked = !hydrated || blocked || authBusy || savingRemote || accountLoading;
  const paletteIdentity = authenticated && remoteIdentity
    ? remoteIdentity
    : authenticated && authUserId
      ? authUserId
      : guestIdentity ?? undefined;

  const entries = useMemo(() => resolveStudioEntries(draft), [draft]);
  const works = useMemo(() => entries.map((entry) => entry.work), [entries]);
  const personalTheme = useMemo(
    () => buildStudioPersonalTheme(draft, paletteIdentity),
    [draft, paletteIdentity],
  );
  const palette = personalTheme.palette;
  const selectedKeys = draft.workKeys;
  const atLimit = selectedKeys.length >= STUDIO_MAX_WORKS;

  const tError = titleError(draft.title);
  const titleValid = tError === null;
  const dirty = saved ? !draftsEqual(draft, saved) : titleValid;
  const storageBlocked = !authenticated && storageNotice === "unavailable";
  const previewReady = hydrated && titleValid && selectedKeys.length > 0 && !storageBlocked && !blocked && !conflict && !accountLoading;
  const canSave = hydrated && titleValid && dirty && !storageBlocked && !blocked && !conflict && !savingRemote && !accountLoading;
  const importOfferVisible = authenticated && !blocked && remoteRevision === 0 && saved === null && guestSavedDraft !== null && draftsEqual(draft, EMPTY_STUDIO_DRAFT);

  const localResults = useMemo(() => searchCatalog(appliedQuery), [appliedQuery]);
  const localPageWorks = localResults.slice((page - 1) * SEARCH_PAGE_SIZE, page * SEARCH_PAGE_SIZE);
  const localHasMore = page * SEARCH_PAGE_SIZE < localResults.length;

  const museum = useMuseumResults(appliedQuery, page, "all", scope === "museums", revision);
  const shownWorks = scope === "local" ? localPageWorks : museum.data.works;
  const loading = scope === "museums" && museum.loading;
  const hasMore = scope === "local" ? localHasMore : museum.data.hasMore;

  const hasContent = draft.title.trim().length > 0 || selectedKeys.length > 0;
  const saveStatus = accountLoading || !hydrated
    ? "loading"
    : blocked || conflict
      ? "error"
      : savingRemote
        ? "loading"
        : storageBlocked
          ? "unavailable"
          : saveFailed
            ? "error"
            : !titleValid
              ? hasContent
                ? "invalid"
                : "unsaved"
              : saved && !dirty
                ? "saved"
                : hasContent
                  ? "dirty"
                  : "unsaved";

  const statusText = accountError
    ? "No se pudo comprobar la cuenta. No se muestra ningún borrador."
    : remoteError
      ? "No se pudo cargar tu galería en este navegador."
      : conflict
        ? "El borrador cambió en otro lugar. Vuelve a cargarlo antes de guardar."
        : saveStatus === "loading"
          ? savingRemote
            ? "Guardando en tu cuenta…"
            : "Comprobando la cuenta…"
          : saveStatus === "unavailable"
            ? "Este navegador no permite guardar"
            : saveStatus === "error"
              ? authenticated
                ? "No se pudo guardar en tu cuenta"
                : "No se pudo guardar en este navegador"
              : saveStatus === "saved"
                ? authenticated
                  ? "Guardado en tu cuenta"
                  : "Guardado en este navegador"
                : saveStatus === "dirty"
                  ? "Cambios sin guardar"
                  : saveStatus === "invalid"
                    ? tError === "too_long"
                      ? "El nombre supera los 80 caracteres"
                      : tError === "invalid"
                        ? "El nombre contiene caracteres no válidos"
                        : "Falta el nombre de la galería"
                    : authenticated
                      ? "Sin guardar en tu cuenta"
                      : "Sin guardar en este navegador";

  const titleHint =
    tError === "too_long"
      ? "Máximo 80 caracteres."
      : tError === "invalid"
        ? "Solo texto, sin etiquetas ni caracteres de control."
        : "1–80 caracteres · texto plano.";

  function persistDraft(): boolean {
    // Authenticated drafts are never cached in localStorage.
    if (!hydrated || userRef.current) return false;
    const clean = validateStudioDraft(draftRef.current);
    if (!clean) return false;
    const ok = writeStudioDraft(browserStorage(), clean);
    if (!ok) {
      setSaveFailed(true);
      return false;
    }
    setDraft(clean);
    draftRef.current = clean;
    setSaved(clean);
    setGuestSavedDraft(clean);
    setSaveFailed(false);
    setStorageNotice("ok");
    return true;
  }

  async function saveRemoteDraft(): Promise<boolean> {
    const clean = validateStudioDraft(draftRef.current);
    const userId = userRef.current;
    if (!clean || !userId) return false;
    const generation = generationRef.current;
    setSavingRemote(true);
    setSaveFailed(false);
    try {
      const response = await saveRemoteStudioDraft({
        title: clean.title,
        workKeys: clean.workKeys,
        expectedRevision: remoteRevisionRef.current,
        expectedUserId: userId,
      });
      if (!isCurrentStudioRequest(generationRef.current, generation, userRef.current, userId)) return false;
      const savedDraftValue = response.draft;
      if (!savedDraftValue) return false;
      const savedStudioDraft = remoteDraftToStudioDraft(savedDraftValue);
      setSaved(savedStudioDraft);
      setRemoteRevision(savedDraftValue.revision);
      remoteRevisionRef.current = savedDraftValue.revision;
      setRemoteIdentity(savedDraftValue.galleryIdentity);
      setConflict(false);
      setSaveFailed(false);
      // Preserve edits made while the save was in flight.
      if (draftsEqual(draftRef.current, clean)) {
        setDraft(savedStudioDraft);
        draftRef.current = savedStudioDraft;
      }
      return true;
    } catch (error) {
      if (!isCurrentStudioRequest(generationRef.current, generation, userRef.current, userId)) return false;
      setSaveFailed(true);
      if (error instanceof StudioRemoteError && error.isConflict) setConflict(true);
      return false;
    } finally {
      if (generationRef.current === generation) setSavingRemote(false);
    }
  }

  async function saveCurrentDraft(): Promise<boolean> {
    return userRef.current ? saveRemoteDraft() : persistDraft();
  }

  function handleSave() {
    void saveCurrentDraft();
  }

  async function handlePreviewClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    event.preventDefault();
    if (!previewReady || savingRemote) return;
    if (dirty) {
      const ok = await saveCurrentDraft();
      if (!ok) return;
    }
    router.push(href);
  }

  async function handleReloadRemote() {
    const userId = userRef.current;
    if (!userId || authBusy) return;
    const generation = ++generationRef.current;
    setSavingRemote(false);
    await loadRemoteForUser(userId, generation, "reload");
  }

  function handleImportGuest() {
    if (!guestSavedDraft || userRef.current === null || remoteRevisionRef.current !== 0) return;
    setDraft(guestSavedDraft);
    draftRef.current = guestSavedDraft;
    setSaveFailed(false);
    setAuthNotice({
      kind: "success",
      text: "Borrador guardado en este navegador importado al editor. Todavía no se ha guardado en tu cuenta.",
    });
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authBusy || !account?.configured) return;
    const action = authMode;
    const email = emailInput.trim();
    const password = passwordInput;
    // Passwords live only in this form state and are cleared immediately.
    setPasswordInput("");
    if (!email || password.length < 6) {
      setAuthNotice({ kind: "error", text: "Revisa el correo y la contraseña (mínimo 6 caracteres)." });
      return;
    }
    setAuthBusy(true);
    setAuthNotice(null);
    // Reset in-memory editor state before changing auth; the stored guest
    // draft in localStorage is intentionally left untouched.
    const generation = ++generationRef.current;
    userRef.current = null;
    resetEditorState();
    setAccountError(false);
    setRemoteError(false);
    setHydrated(false);
    try {
      const session = await postStudioSession({ action, email, password });
      if (generationRef.current !== generation) return;
      userRef.current = session.userId;
      setAccount(session);
      notifyStudioAuthChange();
      if (!session.userId) {
        applyGuestInitial();
        setHydrated(true);
        setAuthNotice({
          kind: "success",
          text: action === "signup"
            ? "Revisa tu correo para confirmar la cuenta y luego entra."
            : "Revisa tu correo para continuar.",
        });
        return;
      }
      const guest = readStudioDraft(browserStorage());
      setGuestSavedDraft(guest.draft);
      setStorageNotice(guest.status);
      if (action === "signup") {
        setAuthNotice({ kind: "success", text: "Cuenta creada. Tu galería remota está lista para componer." });
      }
      const remoteGeneration = ++generationRef.current;
      await loadRemoteForUser(session.userId, remoteGeneration, "initial");
      if (generationRef.current === remoteGeneration) setHydrated(true);
    } catch (error) {
      if (generationRef.current !== generation) return;
      userRef.current = null;
      setAccount(null);
      setAccountError(true);
      setHydrated(true);
      notifyStudioAuthChange();
      setAuthNotice({
        kind: "error",
        text: error instanceof StudioRemoteError && error.message ? error.message : "No se pudo completar el acceso.",
      });
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    if (authBusy || !userRef.current) return;
    setAuthBusy(true);
    setAuthNotice(null);
    // Reset authenticated in-memory state before changing auth. The guest
    // draft in localStorage is preserved and never cleared here.
    const generation = ++generationRef.current;
    userRef.current = null;
    resetEditorState();
    setRemoteError(false);
    setAccountError(false);
    setHydrated(false);
    try {
      const session = await postStudioSession({ action: "signout" });
      if (generationRef.current !== generation) return;
      if (session.userId) throw new Error("Sign-out not confirmed");
      setAccount(session);
      notifyStudioAuthChange();
    } catch {
      if (generationRef.current !== generation) return;
      setAccount(null);
      setAccountError(true);
      setHydrated(true);
      notifyStudioAuthChange();
      setAuthNotice({ kind: "error", text: "No se pudo confirmar el cierre de sesión." });
      return;
    } finally {
      setAuthBusy(false);
    }
    if (generationRef.current === generation) {
      applyGuestInitial();
      setHydrated(true);
    }
  }

  function handleTitleChange(value: string) {
    if (editBlocked) return;
    setSaveFailed(false);
    setDraft((current) => setStudioTitle(current, value));
  }

  function handleAdd(key: string) {
    if (editBlocked) return;
    setSaveFailed(false);
    setDraft((current) => addStudioWork(current, key));
  }

  function handleRemove(key: string) {
    if (editBlocked) return;
    setSaveFailed(false);
    setDraft((current) => removeStudioWork(current, key));
  }

  function handleMove(index: number, delta: -1 | 1) {
    if (editBlocked) return;
    setSaveFailed(false);
    setDraft((current) => moveStudioWork(current, index, delta));
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(queryInput.trim().slice(0, 80));
    setRevision((value) => value + 1);
  }

  function changeScope(next: Scope) {
    setScope(next);
    setPage(1);
  }

  const resultsLabel =
    scope === "local"
      ? appliedQuery
        ? `${localResults.length} coincidencias locales`
        : `${CATALOG_WORKS.length} obras locales verificadas`
      : !appliedQuery
        ? "Escribe para consultar los museos · catálogo local disponible"
        : loading
          ? "Consultando /api/catalog…"
          : museum.data.source === "museum"
            ? "Resultados de museos en vivo"
            : `${CATALOG_WORKS.length} obras locales verificadas`;

  return (
    <div className={styles.shell} data-testid="studio" data-hydrated={hydrated ? "true" : "false"}>
      <header className={styles.intro}>
        <p className={`kicker ${styles.kicker}`}>Estudio · {authenticated ? "Tu cuenta" : "Borrador local"}</p>
        <h1 className={styles.heading}>
          El taller de <em>una mirada.</em>
        </h1>
        <p className={styles.lead}>
          Una pared blanca, luz de porcelana y obras verificadas. Guarda el borrador en este
          navegador o, si hay cuenta configurada, en tu cuenta.
        </p>
      </header>

      {account?.configured || accountError || accountLoading ? (
      <section className={styles.accountPanel} aria-label="Cuenta del Estudio" data-testid="studio-account">
        <div className={styles.accountHead}>
          <div>
            <p className={styles.sectionKicker}>Cuenta</p>
            <h2 className={styles.accountTitle}>Tu cuenta</h2>
          </div>
          <p className={styles.accountText} role="status" aria-live="polite">
            {accountLoading
              ? "Comprobando si hay cuenta…"
              : accountError
                ? "No se pudo comprobar la cuenta. No se muestra ningún borrador."
                : !account?.configured
                  ? "Sin cuenta: borrador local solo en este navegador."
                  : authenticated
                    ? account.email
                      ? `Sesión iniciada: ${account.email}`
                      : "Sesión iniciada."
                    : "Entra o crea una cuenta para guardar la galería en tu cuenta."}
          </p>
        </div>

        {accountError ? (
          <div className={styles.authActions}>
            <button type="button" className={styles.authButton} onClick={() => window.location.reload()}>
              Reintentar
            </button>
          </div>
        ) : null}

        {account?.configured && !authenticated && !accountError ? (
          <form className={styles.authForm} onSubmit={handleAuthSubmit}>
            <div className={styles.authModes} role="group" aria-label="Modo de acceso">
              <button
                type="button"
                className={styles.authModeButton}
                aria-pressed={authMode === "signin"}
                onClick={() => { setAuthMode("signin"); setAuthNotice(null); }}
              >
                Entrar
              </button>
              <button
                type="button"
                className={styles.authModeButton}
                aria-pressed={authMode === "signup"}
                onClick={() => { setAuthMode("signup"); setAuthNotice(null); }}
              >
                Crear cuenta
              </button>
            </div>
            <div className={styles.authRow}>
              <div className={styles.authField}>
                <label htmlFor="studio-email" className={styles.authLabel}>Correo</label>
                <input
                  id="studio-email"
                  className={styles.authInput}
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={emailInput}
                  onChange={(event) => setEmailInput(event.target.value)}
                />
              </div>
              <div className={styles.authField}>
                <label htmlFor="studio-password" className={styles.authLabel}>Contraseña</label>
                <input
                  id="studio-password"
                  className={styles.authInput}
                  type="password"
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={6}
                  maxLength={128}
                  aria-describedby="studio-password-hint"
                  value={passwordInput}
                  onChange={(event) => setPasswordInput(event.target.value)}
                />
              </div>
              <button type="submit" className={styles.authSubmit} disabled={authBusy || accountLoading}>
                {authBusy ? "Un momento…" : authMode === "signin" ? "Entrar" : "Crear cuenta"}
              </button>
            </div>
            <p id="studio-password-hint" className={styles.accountText}>
              Al menos 6 caracteres. La contraseña no se guarda en este navegador.
            </p>
          </form>
        ) : null}

        {authenticated ? (
          <div className={styles.authActions}>
            <button type="button" className={styles.authButton} onClick={handleSignOut} disabled={authBusy}>
              Cerrar sesión
            </button>
            <p className={styles.accountText}>Tu galería vive en tu cuenta y no se copia a este navegador.</p>
          </div>
        ) : null}

        {importOfferVisible ? (
          <div className={styles.importBox}>
            <p className={styles.accountText}>
              Hay un borrador guardado en este navegador y tu cuenta aún no tiene galería. Importarlo
              lo coloca en el editor; nada se sube hasta que guardes.
            </p>
            <button type="button" className={styles.authButton} onClick={handleImportGuest}>
              Importar borrador guardado en este navegador
            </button>
          </div>
        ) : null}

        {(conflict || remoteError) && authenticated ? (
          <div className={styles.importBox} role="status">
            <p className={styles.accountText}>
              {remoteError
                ? "No se pudo cargar tu galería. No se muestra ningún borrador local ni de otra cuenta."
                : "El borrador cambió en otro lugar. Recargar descarta tus cambios sin guardar."}
            </p>
            <button type="button" className={styles.authButton} onClick={handleReloadRemote} disabled={authBusy || savingRemote}>
              Volver a cargar el borrador guardado
            </button>
          </div>
        ) : null}

        {authNotice ? (
          <p className={styles.authNotice} data-kind={authNotice.kind} role="status" aria-live="polite">
            {authNotice.text}
          </p>
        ) : null}
      </section>
      ) : null}

      <nav className={styles.mobileJump} aria-label="Secciones de Estudio">
        <a href="#studio-selection">Selección ({selectedKeys.length}/12)</a>
        <a href="#studio-catalog">Catálogo</a>
        <a href="#preview-title">Vista previa</a>
      </nav>
      <div className={styles.workspace}>
        <section id="studio-selection" className={styles.curation} aria-label="Curación de la galería">
          <div className={styles.titleBar}>
            <div className={styles.titleField}>
              <label htmlFor="gallery-title" className={styles.fieldLabel}>
                Nombre de la galería
              </label>
              <input
                disabled={editBlocked}
                id="gallery-title"
                className={styles.titleInput}
                type="text"
                value={draft.title}
                maxLength={STUDIO_TITLE_MAX}
                autoComplete="off"
                spellCheck={false}
                placeholder="Sin título"
                aria-invalid={tError === "invalid" || tError === "too_long" ? "true" : undefined}
                aria-describedby="gallery-title-hint gallery-save-status"
                onChange={(event) => handleTitleChange(event.target.value)}
              />
              <p id="gallery-title-hint" className={styles.titleHint}>
                {titleHint}
              </p>
            </div>

            <div className={styles.actions}>
              <p
                id="gallery-save-status"
                className={styles.saveStatus}
                data-status={saveStatus}
                role="status"
                aria-live="polite"
              >
                <span className={styles.statusDot} aria-hidden="true" />
                {statusText}
              </p>
              <div className={styles.actionButtons}>
                <button
                  type="button"
                  className={styles.saveButton}
                  onClick={handleSave}
                  disabled={!canSave}
                >
                  {authenticated ? "Guardar en mi cuenta" : "Guardar borrador"}
                </button>
                <Link
                  href="/?mi-galeria=1"
                  className={styles.previewButton}
                  aria-disabled={previewReady ? undefined : "true"}
                  aria-busy={savingRemote ? "true" : undefined}
                  onClick={(event) => void handlePreviewClick(event, "/?mi-galeria=1")}
                >
                  {dirty && previewReady ? "Guardar y recorrer" : "Vista previa"} <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className={styles.localNote}>
                {authenticated
                  ? "Tu cuenta · borrador remoto, sin copia local"
                  : account?.configured
                    ? "Borrador local · sin sesión · solo en este navegador"
                    : "Borrador local · sin cuenta · solo en este navegador"}
              </p>
              {!authenticated && storageNotice === "invalid" ? (
                <p className={styles.recoveredNote} role="status">
                  Se descartó un borrador anterior dañado.
                </p>
              ) : null}
            </div>
          </div>

          <section className={styles.wallSection} aria-labelledby="wall-title">
            <div className={styles.wallHeader}>
              <div>
                <p className={styles.sectionKicker}>Pared de curación</p>
                <h2 id="wall-title" className={styles.wallTitle}>
                  {draft.title.trim() || "Sin título"}
                </h2>
              </div>
              <p className={styles.count} aria-live="polite">
                {entries.length} / {STUDIO_MAX_WORKS}
              </p>
            </div>

            <div className={styles.wall} data-empty={entries.length === 0 ? "true" : "false"}>
              {entries.length === 0 ? (
                <div className={styles.wallEmpty}>
                  <p className={styles.wallEmptyTitle}>Muro en blanco</p>
                  <p className={styles.wallEmptyText}>La luz todavía no encuentra ninguna obra.</p>
                </div>
              ) : (
                <ol className={styles.wallWorks} aria-label="Obras en orden">
                  {entries.map(({ key, work }, index) => {
                    const aspect = `${work.imageWidth / work.imageHeight}`;
                    return (
                      <li key={key} className={styles.hungWork}>
                        <figure className={styles.hungFigure}>
                          <div
                            className={styles.frame}
                            style={{ "--work-aspect": aspect } as CSSProperties}
                          >
                            <img
                              src={work.image}
                              width={work.imageWidth}
                              height={work.imageHeight}
                              alt={work.title}
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <figcaption className={styles.caption}>
                            <span className={styles.order}>{pad2(index + 1)}</span>
                            <span className={styles.workTitle}>{work.title}</span>
                            <span className={styles.workMeta}>
                              {work.artist} · {work.date}
                            </span>
                          </figcaption>
                        </figure>
                        <div className={styles.workActions}>
                          <button
                            type="button"
                            className={styles.smallButton}
                            onClick={() => handleMove(index, -1)}
                            disabled={editBlocked || index === 0}
                            aria-label={`Subir ${work.title} en la pared`}
                          >
                            ↑ Subir
                          </button>
                          <button
                            type="button"
                            className={styles.smallButton}
                            onClick={() => handleMove(index, 1)}
                            disabled={editBlocked || index === entries.length - 1}
                            aria-label={`Bajar ${work.title} en la pared`}
                          >
                            ↓ Bajar
                          </button>
                          <button
                            type="button"
                            className={styles.removeButton}
                            onClick={() => handleRemove(key)}
                            aria-label={`Quitar ${work.title} de la pared`}
                          >
                            Quitar
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>

          <section className={styles.previewSection} aria-labelledby="preview-title">
            <div className={styles.hallFrame}>
              <HallPreview works={works} palette={palette} />
            </div>
            <div className={styles.previewBody}>
              <div>
                <p className={styles.sectionKicker}>Pasillo</p>
                <h2 id="preview-title" className={styles.previewTitle}>
                  Vista previa
                </h2>
              </div>
              <div className={styles.paletteRow} aria-label="Paleta derivada de las obras">
                {[palette.wallAccent, palette.haze, palette.floor, palette.leaf, palette.ui].map(
                  (color, index) => (
                    <span
                      key={`${color}-${index}`}
                      className={styles.swatch}
                      style={{ background: color }}
                      title={color}
                      aria-hidden="true"
                    />
                  ),
                )}
              </div>
              <p className={styles.previewText}>
                {entries.length === 0
                  ? "La arquitectura espera neutra, sin color prestado."
                  : entries.length <= 4
                    ? "La luz toma el color de las obras y la pared recuerda tu orden."
                    : "Las primeras obras asoman al umbral; el resto aguarda pasillo adentro."}
              </p>
              <div className={styles.previewLinks}>
                <Link
                  href="/?mi-galeria=1"
                  className={styles.previewPrimary}
                  aria-disabled={previewReady ? undefined : "true"}
                  aria-busy={savingRemote ? "true" : undefined}
                  onClick={(event) => void handlePreviewClick(event, "/?mi-galeria=1")}
                >
                  {dirty && previewReady ? "Guardar y recorrer" : "Recorrer el pasillo"} <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/?mi-galeria=1&vista=estatica"
                  className={styles.previewSecondary}
                  aria-disabled={previewReady ? undefined : "true"}
                  aria-busy={savingRemote ? "true" : undefined}
                  onClick={(event) => void handlePreviewClick(event, "/?mi-galeria=1&vista=estatica")}
                >
                  {dirty && previewReady ? "Guardar y ver estático" : "Vista estática"}
                </Link>
              </div>
            </div>
          </section>
        </section>

        <aside id="studio-catalog" className={styles.catalogPanel} aria-label="Catálogo de obras">
          <div className={styles.catalogHead}>
            <div>
              <p className={styles.sectionKicker}>Catálogo</p>
              <h2 className={styles.catalogTitle}>Obras verificadas</h2>
            </div>
            <div className={styles.scopes} role="group" aria-label="Origen de las obras">
              <button
                type="button"
                className={styles.scopeButton}
                aria-pressed={scope === "local"}
                onClick={() => changeScope("local")}
              >
                Local
              </button>
              <button
                type="button"
                className={styles.scopeButton}
                aria-pressed={scope === "museums"}
                onClick={() => changeScope("museums")}
              >
                Museos
              </button>
            </div>
          </div>

          <form className={styles.searchForm} role="search" onSubmit={handleSearchSubmit}>
            <label htmlFor="studio-search" className={styles.searchLabel}>
              Buscar obra, artista o tema
            </label>
            <div className={styles.searchRow}>
              <input
                id="studio-search"
                className={styles.searchInput}
                type="search"
                inputMode="search"
                value={queryInput}
                maxLength={80}
                autoComplete="off"
                placeholder="Monet, flores, retrato…"
                onChange={(event) => setQueryInput(event.target.value)}
              />
              <button type="submit" className={styles.searchButton}>
                Buscar
              </button>
            </div>
          </form>

          <div className={styles.resultsMeta} aria-live="polite">
            <p>{resultsLabel}</p>
            <p>
              Página {page}
              {scope === "local" && localResults.length > 0
                ? ` · ${Math.ceil(localResults.length / SEARCH_PAGE_SIZE)}`
                : ""}
            </p>
          </div>

          {scope === "museums" && !loading && museum.data.unavailable.length > 0 ? (
            <p className={styles.notice} role="status">
              No se pudieron recuperar todas las obras de una fuente. Se muestra lo verificado.
            </p>
          ) : null}

          {!loading && shownWorks.length === 0 ? (
            <div className={styles.emptyResults} role="status">
              <p className={styles.emptyResultsTitle}>Sin coincidencias</p>
              <p className={styles.emptyResultsText}>
                {appliedQuery
                  ? `Ninguna obra verificada coincide con «${appliedQuery}».`
                  : "No hay obras disponibles en esta página."}
              </p>
            </div>
          ) : (
            <ul className={styles.resultsList} aria-busy={loading}>
              {shownWorks.map((work) => {
                const key = catalogKey(work);
                const localKey = getLocalCatalogKey(work);
                const localWork = localKey ? getLocalCatalogWork(localKey) ?? null : null;
                const displayWork = localWork ?? work;
                const selected = localKey !== null && selectedKeys.includes(localKey);
                return (
                  <li key={key} className={styles.catalogItem}>
                    <div className={styles.thumb}>
                      <img
                        src={displayWork.image}
                        width={displayWork.imageWidth}
                        height={displayWork.imageHeight}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className={styles.itemBody}>
                      <p className={styles.itemTitle}>{displayWork.title}</p>
                      <p className={styles.itemMeta}>
                        {displayWork.artist} · {displayWork.date}
                      </p>
                      <p className={styles.itemMuseum}>{displayWork.museum}</p>
                      <div className={styles.itemActionRow}>
                        {selected && localKey ? (
                          <button
                            type="button"
                            className={styles.removeButton}
                            onClick={() => handleRemove(localKey)}
                            aria-label={`Quitar ${displayWork.title} de la pared`}
                          >
                            Quitar
                          </button>
                        ) : localKey ? (
                          <button
                            type="button"
                            className={styles.addButton}
                            disabled={atLimit || editBlocked}
                            onClick={() => handleAdd(localKey)}
                            aria-label={
                              atLimit
                                ? `Límite de ${STUDIO_MAX_WORKS} obras alcanzado`
                                : `Añadir ${displayWork.title} a la pared`
                            }
                          >
                            {atLimit ? "Límite 12" : "Añadir"}
                          </button>
                        ) : (
                          <span className={styles.remoteOnly}>Solo consulta · sin ficha local</span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <nav className={styles.pagination} aria-label="Paginación del catálogo del estudio">
            <button
              type="button"
              className={styles.pageButton}
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              ← Anterior
            </button>
            <button
              type="button"
              className={styles.pageButton}
              disabled={!hasMore || loading || page >= 20}
              onClick={() => setPage((current) => current + 1)}
            >
              Siguiente →
            </button>
          </nav>
        </aside>
      </div>
    </div>
  );
}
