/**
 * Borrador local del Estudio FRAME.
 *
 * El borrador vive únicamente en localStorage del navegador y nunca guarda
 * HTML, metadatos copiados ni URLs: solo un título de texto y claves
 * `provider:id` de obras presentes en el catálogo local verificado.
 */
import { CATALOG_WORKS, catalogKey } from "./catalog";
import type { Artwork } from "./works";
import { buildPersonalTheme, PERSONAL_GALLERY_IDENTITY, type HubTheme } from "./hubThemes";

export const STUDIO_STORAGE_KEY = "frame:studio:draft:v1";
/** Separate identity key: the guest draft shape above stays unchanged. */
export const STUDIO_GALLERY_IDENTITY_KEY = "frame:studio:gallery-identity:v1";

const STUDIO_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStudioUuid(value: unknown): value is string {
  return typeof value === "string" && STUDIO_UUID_RE.test(value.trim());
}

function defaultStudioUuid(): string {
  const cryptoObj = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") return cryptoObj.randomUUID();
  const bytes = new Uint8Array(16);
  cryptoObj?.getRandomValues?.(bytes);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] ??= Math.floor(Math.random() * 256);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Stable per-browser guest gallery UUID (palette identity only). Stored
 * under a separate key so the existing guest draft shape is unchanged.
 * Returns null only when no generator can produce a valid UUID.
 */
export function readOrCreateLocalGalleryIdentity(
  storage: Pick<Storage, "getItem" | "setItem"> | null | undefined,
  generate: () => string = defaultStudioUuid,
): string | null {
  let generated: string | null = null;
  const candidate = (): string | null => {
    try {
      const value = generate();
      return isStudioUuid(value) ? value.trim().toLowerCase() : null;
    } catch {
      return null;
    }
  };
  if (!storage) {
    generated = candidate();
    return generated;
  }
  let existing: string | null = null;
  try {
    existing = storage.getItem(STUDIO_GALLERY_IDENTITY_KEY);
  } catch {
    existing = null;
  }
  if (existing && isStudioUuid(existing)) return existing.trim().toLowerCase();
  generated = candidate();
  if (!generated) return null;
  try {
    storage.setItem(STUDIO_GALLERY_IDENTITY_KEY, generated);
  } catch {
    // Read-only storage: the generated identity still serves this session.
  }
  return generated;
}
export const STUDIO_SCHEMA_VERSION = 1 as const;
export const STUDIO_MAX_WORKS = 12;
export const STUDIO_TITLE_MIN = 1;
export const STUDIO_TITLE_MAX = 80;
export const STUDIO_PREVIEW_QUERY = "mi-galeria=1";

export interface StudioDraft {
  readonly version: typeof STUDIO_SCHEMA_VERSION;
  readonly title: string;
  readonly workKeys: readonly string[];
}

export const EMPTY_STUDIO_DRAFT: StudioDraft = Object.freeze({
  version: STUDIO_SCHEMA_VERSION,
  title: "",
  workKeys: Object.freeze([]) as readonly string[],
});

const LOCAL_BY_KEY: ReadonlyMap<string, Artwork> = new Map(
  CATALOG_WORKS.map((work) => [catalogKey(work), work]),
);

export function localCatalogWorks(): readonly Artwork[] {
  return CATALOG_WORKS;
}

export function getLocalCatalogWork(key: string): Artwork | undefined {
  return LOCAL_BY_KEY.get(key);
}

/** Clave `provider:id` solo cuando la obra pertenece al catálogo local verificado. */
export function getLocalCatalogKey(work: Artwork): string | null {
  const key = catalogKey(work);
  return LOCAL_BY_KEY.has(key) ? key : null;
}

export type StudioTitleError = "required" | "too_long" | "invalid" | null;

export function titleError(raw: string): StudioTitleError {
  const title = raw.trim();
  if (title.length < STUDIO_TITLE_MIN) return "required";
  if (title.length > STUDIO_TITLE_MAX) return "too_long";
  // Plain text only: no markup and no control characters.
  if (/[<>]/.test(title) || /[\u0000-\u001f\u007f]/.test(title)) return "invalid";
  return null;
}

export function validateStudioDraft(value: unknown): StudioDraft | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (record.version !== STUDIO_SCHEMA_VERSION) return null;
  if (typeof record.title !== "string") return null;
  if (titleError(record.title) !== null) return null;
  if (!Array.isArray(record.workKeys)) return null;
  if (record.workKeys.length > STUDIO_MAX_WORKS) return null;

  const workKeys: string[] = [];
  const seen = new Set<string>();
  for (const item of record.workKeys) {
    if (typeof item !== "string" || !LOCAL_BY_KEY.has(item) || seen.has(item)) return null;
    seen.add(item);
    workKeys.push(item);
  }
  return {
    version: STUDIO_SCHEMA_VERSION,
    title: record.title.trim(),
    workKeys,
  };
}

export function parseStudioDraft(raw: string | null): StudioDraft | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 8192) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return validateStudioDraft(parsed);
}

export function serializeStudioDraft(draft: unknown): string | null {
  const clean = validateStudioDraft(draft);
  if (!clean) return null;
  return JSON.stringify({
    version: clean.version,
    title: clean.title,
    workKeys: clean.workKeys,
  });
}

export interface StudioStorageRead {
  readonly draft: StudioDraft | null;
  readonly status: "empty" | "ok" | "invalid" | "unavailable";
}

export function readStudioDraft(storage: Pick<Storage, "getItem" | "removeItem"> | null | undefined): StudioStorageRead {
  if (!storage) return { draft: null, status: "unavailable" };
  let raw: string | null;
  try {
    raw = storage.getItem(STUDIO_STORAGE_KEY);
  } catch {
    return { draft: null, status: "unavailable" };
  }
  if (raw === null) return { draft: null, status: "empty" };
  const draft = parseStudioDraft(raw);
  if (!draft) {
    try {
      storage.removeItem(STUDIO_STORAGE_KEY);
    } catch {
      // Storage is read-only or unavailable; the caller still receives a safe empty state.
    }
    return { draft: null, status: "invalid" };
  }
  return { draft, status: "ok" };
}

export function writeStudioDraft(storage: Pick<Storage, "setItem"> | null | undefined, draft: unknown): boolean {
  if (!storage) return false;
  const serialized = serializeStudioDraft(draft);
  if (!serialized) return false;
  try {
    storage.setItem(STUDIO_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function clearStudioDraft(storage: Pick<Storage, "removeItem"> | null | undefined): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(STUDIO_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function addStudioWork(draft: StudioDraft, key: string): StudioDraft {
  if (draft.workKeys.length >= STUDIO_MAX_WORKS) return draft;
  if (!LOCAL_BY_KEY.has(key) || draft.workKeys.includes(key)) return draft;
  return { ...draft, workKeys: [...draft.workKeys, key] };
}

export function removeStudioWork(draft: StudioDraft, key: string): StudioDraft {
  if (!draft.workKeys.includes(key)) return draft;
  return { ...draft, workKeys: draft.workKeys.filter((item) => item !== key) };
}

export function moveStudioWork(draft: StudioDraft, index: number, delta: -1 | 1): StudioDraft {
  const target = index + delta;
  if (!Number.isInteger(index) || index < 0 || index >= draft.workKeys.length) return draft;
  if (target < 0 || target >= draft.workKeys.length) return draft;
  const workKeys = [...draft.workKeys];
  [workKeys[index], workKeys[target]] = [workKeys[target], workKeys[index]];
  return { ...draft, workKeys };
}

export function moveStudioWorkUp(draft: StudioDraft, index: number): StudioDraft {
  return moveStudioWork(draft, index, -1);
}

export function moveStudioWorkDown(draft: StudioDraft, index: number): StudioDraft {
  return moveStudioWork(draft, index, 1);
}

export function setStudioTitle(draft: StudioDraft, title: string): StudioDraft {
  return draft.title === title ? draft : { ...draft, title };
}

export function draftsEqual(a: StudioDraft | null, b: StudioDraft | null): boolean {
  if (!a || !b) return a === b;
  return (
    a.version === b.version &&
    a.title === b.title &&
    a.workKeys.length === b.workKeys.length &&
    a.workKeys.every((key, index) => key === b.workKeys[index])
  );
}

export interface StudioEntry {
  readonly key: string;
  readonly work: Artwork;
}

export function resolveStudioEntries(draft: Pick<StudioDraft, "workKeys">): StudioEntry[] {
  const entries: StudioEntry[] = [];
  for (const key of draft.workKeys) {
    const work = LOCAL_BY_KEY.get(key);
    if (work) entries.push({ key, work });
  }
  return entries;
}

export function resolveStudioWorks(draft: Pick<StudioDraft, "workKeys">): Artwork[] {
  return resolveStudioEntries(draft).map((entry) => entry.work);
}

/**
 * Tema del pasillo personal: orden del borrador + identidad de paleta.
 * Guests pass their per-browser UUID; authenticated drafts pass the remote
 * gallery UUID. The default keeps the historical local identity. An empty
 * draft always derives the white palette regardless of identity.
 */
export function buildStudioPersonalTheme(
  draft: Pick<StudioDraft, "workKeys">,
  galleryIdentity: string = PERSONAL_GALLERY_IDENTITY,
): HubTheme {
  const orderedIds = resolveStudioWorks(draft).map((work) => work.id);
  return buildPersonalTheme(galleryIdentity, orderedIds);
}

export function isStudioPreviewSearch(search: string): boolean {
  try {
    const values = new URLSearchParams(search).getAll("mi-galeria");
    return values.length === 1 && values[0] === "1";
  } catch {
    return false;
  }
}
