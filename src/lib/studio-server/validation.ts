/**
 * Pure validation helpers for the personal-studio server API.
 *
 * This module intentionally has no imports from Next.js or Supabase so it can
 * be unit-tested directly (see scripts/test-studio-api.cjs). Known catalog
 * keys are injected by the caller, built from src/data/catalog.ts on the server.
 */

export const MAX_JSON_BODY_BYTES = 16_384;
export const STUDIO_TITLE_MIN = 1;
export const STUDIO_TITLE_MAX = 80;
export const STUDIO_MAX_WORK_KEYS = 12;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_GALLERY_IDENTITY_LENGTH = 128;
export const MAX_AUTH_CODE_LENGTH = 512;

export type SessionAction = "signin" | "signup" | "signout";

export type ParsedSessionRequest =
  | { readonly action: "signout" }
  | { readonly action: "signin" | "signup"; readonly email: string; readonly password: string };

export interface DraftSaveInput {
  readonly title: string;
  readonly workKeys: readonly string[];
  readonly expectedRevision: number;
  /** Scope guard only: must equal the verified getUser() id. Never used for auth. */
  readonly expectedUserId: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStudioUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

function cleanUserId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toLowerCase();
  return UUID_RE.test(id) ? id : null;
}

/**
 * Guard against cross-tab account switches: the client-declared expected
 * user must equal the server-verified user. This never authenticates the
 * request; identity always comes from getUser() in the route handler.
 */
export function matchesExpectedUserId(expectedUserId: unknown, verifiedUserId: unknown): boolean {
  const expected = cleanUserId(expectedUserId);
  const verified = cleanUserId(verifiedUserId);
  return expected !== null && verified !== null && expected === verified;
}

export interface PersonalDraft {
  readonly title: string;
  readonly workKeys: readonly string[];
  readonly galleryIdentity: string;
  readonly revision: number;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: UnknownRecord, allowed: readonly string[]): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

// Parity with the local editor (studioDraft.titleError) and SQL ([[:cntrl:]<>]):
// every control character is rejected, including tab, LF and CR.
const CONTROL_CHARS = /[<>\u0000-\u001f\u007f]/;

function cleanTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const title = value.trim();
  if (title.length < STUDIO_TITLE_MIN || title.length > STUDIO_TITLE_MAX) return null;
  if (CONTROL_CHARS.test(title)) return null;
  return title;
}

function cleanWorkKeys(value: unknown, knownKeys: ReadonlySet<string>): readonly string[] | null {
  if (!Array.isArray(value) || value.length > STUDIO_MAX_WORK_KEYS) return null;
  const seen = new Set<string>();
  const workKeys: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !knownKeys.has(item) || seen.has(item)) return null;
    seen.add(item);
    workKeys.push(item);
  }
  return workKeys;
}

function cleanRevision(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return null;
  return value;
}

function cleanGalleryIdentity(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const identity = value.trim();
  if (identity.length < 1 || identity.length > MAX_GALLERY_IDENTITY_LENGTH) return null;
  if (CONTROL_CHARS.test(identity) || /\s/.test(identity)) return null;
  return identity;
}

function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > MAX_EMAIL_LENGTH) return null;
  if (CONTROL_CHARS.test(email) || /\s/.test(email)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function cleanPassword(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length < MIN_PASSWORD_LENGTH || value.length > MAX_PASSWORD_LENGTH) return null;
  if (value.includes("\u0000")) return null;
  return value;
}

/** Strict session POST body: no extra keys, no user-supplied owner fields. */
export function parseSessionRequest(value: unknown): ParsedSessionRequest | null {
  if (!isRecord(value)) return null;
  const action = value.action;
  if (action !== "signin" && action !== "signup" && action !== "signout") return null;
  if (action === "signout") {
    return hasOnlyKeys(value, ["action"]) ? { action } : null;
  }
  if (!hasOnlyKeys(value, ["action", "email", "password"])) return null;
  const email = cleanEmail(value.email);
  const password = cleanPassword(value.password);
  if (!email || !password) return null;
  return { action, email, password };
}

/** Strict draft save body: { title, workKeys, expectedRevision, expectedUserId } and nothing else. */
export function parseDraftSaveRequest(
  value: unknown,
  knownKeys: ReadonlySet<string>,
): DraftSaveInput | null {
  if (!isRecord(value)) return null;
  if (!hasOnlyKeys(value, ["title", "workKeys", "expectedRevision", "expectedUserId"])) return null;
  const title = cleanTitle(value.title);
  const workKeys = cleanWorkKeys(value.workKeys, knownKeys);
  const expectedRevision = cleanRevision(value.expectedRevision);
  const expectedUserId = cleanUserId(value.expectedUserId);
  if (!title || !workKeys || expectedRevision === null || !expectedUserId) return null;
  return { title, workKeys, expectedRevision, expectedUserId };
}

function parseDraftObject(
  record: UnknownRecord,
  knownKeys: ReadonlySet<string>,
): PersonalDraft | null {
  const title = cleanTitle(record.title);
  const workKeys = cleanWorkKeys(
    record.workKeys ?? record.work_keys ?? record.artworkKeys ?? record.artwork_keys,
    knownKeys,
  );
  const galleryIdentity = cleanGalleryIdentity(
    record.galleryIdentity ?? record.gallery_identity,
  );
  const revision = cleanRevision(record.revision);
  if (!title || !workKeys || !galleryIdentity || revision === null) return null;
  return { title, workKeys, galleryIdentity, revision };
}

/**
 * Normalizes a personal-gallery RPC payload to `{ draft }`, returning only the
 * fields the client needs. Returns null when the payload does not match the
 * expected schema (fail closed: callers must not forward it). A missing draft
 * (null / empty array / `{ draft: null }`) yields `{ draft: null }`.
 */
export function normalizeRpcDraft(
  data: unknown,
  knownKeys: ReadonlySet<string>,
): { readonly draft: PersonalDraft | null } | null {
  if (data === null || data === undefined) return { draft: null };
  if (Array.isArray(data)) {
    if (data.length === 0) return { draft: null };
    if (data.length !== 1) return null;
    return normalizeRpcDraft(data[0], knownKeys);
  }
  if (!isRecord(data)) return null;
  if ("draft" in data) {
    const inner = data.draft;
    if (inner === null || inner === undefined) return { draft: null };
    if (!isRecord(inner)) return null;
    const draft = parseDraftObject(inner, knownKeys);
    return draft ? { draft } : null;
  }
  const draft = parseDraftObject(data, knownKeys);
  return draft ? { draft } : null;
}

export type RpcErrorStatus = 400 | 401 | 409 | 502;

const CONFLICT_CODES: ReadonlySet<string> = new Set(["40001", "23505"]);
const UNAUTHORIZED_CODES: ReadonlySet<string> = new Set(["28000", "42501", "PGRST301"]);
const INVALID_CODES: ReadonlySet<string> = new Set([
  "22001",
  "22003",
  "22007",
  "22008",
  "22012",
  "22023",
  "22P02",
  "23502",
  "23503",
  "23506",
  "23514",
]);

/** Maps a database/PostgREST error code to a safe HTTP status. Never echoes messages. */
export function classifyRpcErrorCode(code: unknown): RpcErrorStatus {
  const normalized = typeof code === "string" ? code : typeof code === "number" ? String(code) : "";
  if (CONFLICT_CODES.has(normalized)) return 409;
  if (UNAUTHORIZED_CODES.has(normalized)) return 401;
  if (INVALID_CODES.has(normalized) || normalized.startsWith("22")) return 400;
  return 502;
}

export function rpcErrorStatus(error: unknown): RpcErrorStatus {
  if (isRecord(error)) return classifyRpcErrorCode(error.code);
  return 502;
}

export function isJsonContentType(value: string | null): boolean {
  if (!value) return false;
  return value.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/**
 * Same-origin check for CSRF protection: the Origin header must be present and
 * its origin must match the request origin. The received Host header is also
 * accepted because Next.js may normalize the absolute request URL host (for
 * example 127.0.0.1 -> localhost); browsers set Origin and Host from the same
 * visited URL, so a cross-site Origin still cannot match either one.
 */
export function isSameOriginRequest(
  origin: string | null,
  requestUrl: string,
  hostHeader?: string | null,
): boolean {
  if (!origin || origin === "null") return false;
  try {
    const originUrl = new URL(origin);
    const targetUrl = new URL(requestUrl);
    if (originUrl.origin === targetUrl.origin) return true;
    if (hostHeader) {
      const hostUrl = new URL(`${targetUrl.protocol}//${hostHeader}`);
      return originUrl.origin === hostUrl.origin;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Extracts the OAuth/PKCE `code` from the auth callback query. Any other
 * parameter (notably `next`) is ignored, and provider error parameters abort.
 */
export function extractAuthCode(params: URLSearchParams): string | null {
  if (params.has("error") || params.has("error_code") || params.has("error_description")) {
    return null;
  }
  const code = params.get("code");
  if (!code || code.length > MAX_AUTH_CODE_LENGTH) return null;
  if (/[\s\u0000-\u001f\u007f]/.test(code)) return null;
  return code;
}

/**
 * Validates a configured public site URL and returns its origin. Credentials,
 * query strings and fragments are rejected; a path is dropped in favor of the
 * origin so redirects are always built from the trusted origin alone.
 */
export function trustedSiteOrigin(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Returns the origin of the first configured value. If that value is present
 * but invalid, fails closed (null) instead of falling back to another origin.
 */
export function pickTrustedSiteOrigin(
  ...values: readonly (string | undefined | null)[]
): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return trustedSiteOrigin(value);
    }
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Supabase configuration guard (no privilege escalation)                      */
/* -------------------------------------------------------------------------- */

export function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

/** HTTPS is required, except for explicit loopback HTTP (local dev only). */
export function isAllowedStudioSupabaseUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl.trim());
    if (url.username || url.password) return false;
    if (url.protocol === "https:") return true;
    if (url.protocol === "http:") return isLoopbackHostname(url.hostname);
    return false;
  } catch {
    return false;
  }
}

function decodeJwtPayload(part: string): Record<string, unknown> | null {
  try {
    let json: string;
    const BufferCtor = (globalThis as { Buffer?: typeof Buffer }).Buffer;
    if (BufferCtor) {
      json = BufferCtor.from(part, "base64url").toString("utf8");
    } else {
      const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
      json = decodeURIComponent(
        atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))
          .split("")
          .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join(""),
      );
    }
    const parsed: unknown = JSON.parse(json);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Rejects secret/service-role keys if one is placed in the anon/publishable
 * slot: new-format `sb_secret_…` keys and legacy JWTs whose role claim is
 * `service_role`. Legacy anon JWTs and `sb_publishable_…` keys are allowed.
 */
export function isServiceRoleOrSecretKey(rawKey: string): boolean {
  const key = rawKey.trim();
  if (!key) return true;
  if (key.startsWith("sb_secret_")) return true;
  const parts = key.split(".");
  if (parts.length === 3 && parts.every((part) => part.length > 0)) {
    const payload = decodeJwtPayload(parts[1] ?? "");
    if (payload?.role === "service_role") return true;
  }
  return false;
}

/** Combined fail-closed check used by the server config reader. */
export function isAllowedStudioSupabaseConfig(rawUrl: string, rawKey: string): boolean {
  const key = rawKey.trim();
  if (!key || isServiceRoleOrSecretKey(key)) return false;
  return isAllowedStudioSupabaseUrl(rawUrl);
}

export type JsonBodyResult =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly reason: "content-type" | "too-large" | "invalid-json" };

/** Reads a bounded JSON request body, enforcing content type and size first. */
export async function readJsonBody(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<JsonBodyResult> {
  if (!isJsonContentType(request.headers.get("content-type"))) {
    return { ok: false, reason: "content-type" };
  }
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, reason: "too-large" };
  }

  let text: string;
  try {
    if (request.body) {
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, reason: "too-large" };
        }
        chunks.push(value);
      }
      const combined = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }
      text = new TextDecoder().decode(combined);
    } else {
      text = await request.text();
      if (new TextEncoder().encode(text).length > maxBytes) {
        return { ok: false, reason: "too-large" };
      }
    }
  } catch {
    return { ok: false, reason: "invalid-json" };
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: "invalid-json" };
  }
}
