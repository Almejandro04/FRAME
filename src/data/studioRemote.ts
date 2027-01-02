/**
 * Client for the personal-studio server endpoints.
 *
 * Pure parsing/guard helpers live here so offline tests can exercise them
 * without a network. Authenticated drafts are never written to
 * localStorage; the only persistence remains the guest draft handled by
 * studioDraft.ts.
 */
import {
  isStudioUuid,
  titleError,
  validateStudioDraft,
  type StudioDraft,
} from "./studioDraft";

export interface StudioSessionInfo {
  readonly configured: boolean;
  readonly userId: string | null;
  readonly email?: string;
}

export interface RemoteStudioDraft {
  readonly title: string;
  readonly workKeys: readonly string[];
  /** Remote gallery UUID (exhibition id) — the authenticated palette identity. */
  readonly galleryIdentity: string;
  readonly revision: number;
}

export interface RemoteStudioDraftResponse {
  readonly userId: string;
  readonly draft: RemoteStudioDraft | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parses GET/POST /api/studio/session payloads. Returns null when malformed. */
export function parseStudioSession(value: unknown): StudioSessionInfo | null {
  if (!isRecord(value) || typeof value.configured !== "boolean") return null;
  if (value.userId !== null && !isStudioUuid(value.userId)) return null;
  const userId = value.userId === null ? null : (value.userId as string).trim().toLowerCase();
  if (!value.configured && userId !== null) return null;
  if (value.email !== undefined && (typeof value.email !== "string" || value.email.trim() === "" || value.email.length > 254)) {
    return null;
  }
  const email = typeof value.email === "string" ? value.email.trim().toLowerCase() : undefined;
  return email ? { configured: value.configured, userId, email } : { configured: value.configured, userId };
}

/** Parses a remote draft object into the local draft shape, or null. */
export function parseRemoteStudioDraft(value: unknown): RemoteStudioDraft | null {
  if (!isRecord(value)) return null;
  if (typeof value.title !== "string" || titleError(value.title) !== null) return null;
  if (!isStudioUuid(value.galleryIdentity)) return null;
  if (typeof value.revision !== "number" || !Number.isSafeInteger(value.revision) || value.revision < 1) return null;
  const clean = validateStudioDraft({ version: 1, title: value.title, workKeys: value.workKeys });
  if (!clean) return null;
  return {
    title: clean.title,
    workKeys: clean.workKeys,
    galleryIdentity: (value.galleryIdentity as string).trim().toLowerCase(),
    revision: value.revision,
  };
}

/**
 * Parses a GET/POST /api/studio response and verifies it is scoped to the
 * current account: the returned userId (from server getUser()) must equal
 * expectedUserId. Any mismatch or malformed shape fails closed (null).
 */
export function parseRemoteDraftResponse(
  value: unknown,
  expectedUserId: string,
): RemoteStudioDraftResponse | null {
  if (!isRecord(value) || !isStudioUuid(value.userId) || !isStudioUuid(expectedUserId)) return null;
  const userId = (value.userId as string).trim().toLowerCase();
  if (userId !== expectedUserId.trim().toLowerCase()) return null;
  if (value.draft === null) return { userId, draft: null };
  const draft = parseRemoteStudioDraft(value.draft);
  return draft ? { userId, draft } : null;
}

export function remoteDraftToStudioDraft(draft: RemoteStudioDraft): StudioDraft {
  return { version: 1, title: draft.title, workKeys: [...draft.workKeys] };
}

/**
 * Stale-response guard: a request is current only while both the generation
 * counter and the account id are unchanged. Callers bump the generation
 * before every auth switch so late responses are always ignored.
 */
export function isCurrentStudioRequest(
  currentGeneration: number,
  requestGeneration: number,
  currentUserId: string | null,
  requestUserId: string | null,
): boolean {
  if (currentGeneration !== requestGeneration) return false;
  const current = currentUserId?.trim().toLowerCase() ?? null;
  const requested = requestUserId?.trim().toLowerCase() ?? null;
  return current === requested;
}

export type StudioBootDecision =
  | { readonly kind: "guest" }
  | { readonly kind: "remote"; readonly draft: RemoteStudioDraft | null }
  | { readonly kind: "error" };

/**
 * Pure boot decision shared by the Studio and the Atrio:
 * - unconfigured / no session user -> guest (localStorage draft allowed)
 * - verified session user + matching remote response -> remote
 * - anything else (unknown session, failed or mismatched remote) -> error:
 *   fail closed, never show a guest or another account's draft.
 */
export function resolveStudioBoot(
  session: StudioSessionInfo | null,
  remote: RemoteStudioDraftResponse | null,
): StudioBootDecision {
  if (!session) return { kind: "error" };
  if (!session.configured || !session.userId) return { kind: "guest" };
  if (remote && remote.userId === session.userId) return { kind: "remote", draft: remote.draft };
  return { kind: "error" };
}

/* -------------------------------------------------------------------------- */
/* Fetch wrappers (injectable for offline tests)                              */
/* -------------------------------------------------------------------------- */

export class StudioRemoteError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "StudioRemoteError";
    this.status = status;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export const STUDIO_AUTH_CHANGE_KEY = "frame:studio:auth-change:v1";
/** Cross-tab invalidation marker contains no identity or draft data. */
export function notifyStudioAuthChange(): void {
  try { window.localStorage.setItem(STUDIO_AUTH_CHANGE_KEY, String(Date.now()) + ":" + Math.random()); } catch {}
}
function defaultFetch(): FetchLike {
  return (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(12_000) });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function serverErrorMessage(value: unknown): string | undefined {
  if (!isRecord(value) || typeof value.error !== "string") return undefined;
  const message = value.error.trim();
  return message.length > 0 && message.length <= 240 ? message : undefined;
}

async function requireOk(response: Response, fallback: string): Promise<unknown> {
  const body = await readJson(response);
  if (!response.ok) {
    throw new StudioRemoteError(serverErrorMessage(body) ?? fallback, response.status);
  }
  return body;
}

/** GET /api/studio/session. Throws StudioRemoteError on network/HTTP/shape failure. */
export async function fetchStudioSession(fetchImpl: FetchLike = defaultFetch()): Promise<StudioSessionInfo> {
  let response: Response;
  try {
    response = await fetchImpl("/api/studio/session", { credentials: "same-origin", cache: "no-store" });
  } catch {
    throw new StudioRemoteError("No se pudo comprobar la cuenta.");
  }
  const body = await requireOk(response, "No se pudo comprobar la cuenta.");
  const session = parseStudioSession(body);
  if (!session) throw new StudioRemoteError("No se pudo comprobar la cuenta.", response.status);
  return session;
}

/** POST /api/studio/session { action, email?, password? }. Passwords are never stored. */
export async function postStudioSession(
  payload:
    | { readonly action: "signin" | "signup"; readonly email: string; readonly password: string }
    | { readonly action: "signout" },
  fetchImpl: FetchLike = defaultFetch(),
): Promise<StudioSessionInfo> {
  let response: Response;
  try {
    response = await fetchImpl("/api/studio/session", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new StudioRemoteError("No se pudo completar la solicitud.");
  }
  const body = await requireOk(response, "No se pudo completar la solicitud.");
  const session = parseStudioSession(body);
  if (!session) throw new StudioRemoteError("No se pudo completar la solicitud.", response.status);
  return session;
}

/** GET /api/studio for a verified session user. Throws on any failure/mismatch. */
export async function fetchRemoteStudioDraft(
  userId: string,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<RemoteStudioDraftResponse> {
  let response: Response;
  try {
    response = await fetchImpl("/api/studio", { credentials: "same-origin", cache: "no-store" });
  } catch {
    throw new StudioRemoteError("No se pudo cargar el borrador.");
  }
  const body = await requireOk(response, "No se pudo cargar el borrador.");
  const parsed = parseRemoteDraftResponse(body, userId);
  if (!parsed) throw new StudioRemoteError("No se pudo cargar el borrador.", response.status);
  return parsed;
}

export interface SaveRemoteStudioDraftInput {
  readonly title: string;
  readonly workKeys: readonly string[];
  readonly expectedRevision: number;
  readonly expectedUserId: string;
}

/** POST /api/studio with expectedRevision + expectedUserId scope guard. */
export async function saveRemoteStudioDraft(
  input: SaveRemoteStudioDraftInput,
  fetchImpl: FetchLike = defaultFetch(),
): Promise<RemoteStudioDraftResponse> {
  let response: Response;
  try {
    response = await fetchImpl("/api/studio", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: input.title,
        workKeys: input.workKeys,
        expectedRevision: input.expectedRevision,
        expectedUserId: input.expectedUserId,
      }),
    });
  } catch {
    throw new StudioRemoteError("No se pudo guardar el borrador.");
  }
  const body = await requireOk(response, "No se pudo guardar el borrador.");
  const parsed = parseRemoteDraftResponse(body, input.expectedUserId);
  if (!parsed || !parsed.draft) {
    throw new StudioRemoteError("No se pudo guardar el borrador.", response.status);
  }
  return parsed;
}
