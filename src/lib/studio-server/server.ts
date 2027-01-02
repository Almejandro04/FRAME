import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { CATALOG_WORKS, catalogKey } from "../../data/catalog";
import { isAllowedStudioSupabaseConfig, pickTrustedSiteOrigin } from "./validation";

/**
 * Server-only Supabase wiring for the personal studio.
 *
 * Uses the official cookie adapter from @supabase/ssr with Next.js cookies()
 * (route handlers can write refreshed session cookies). Only the public
 * URL + anon/publishable key are ever read: no service-role key, ever.
 * User metadata is never trusted; identity is validated with getUser().
 */

export interface StudioSupabaseConfig {
  readonly url: string;
  readonly key: string;
}

function firstEnv(...names: readonly string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

/**
 * Reads Supabase configuration from the environment. Supports the names in
 * .env.example (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY),
 * the current publishable-key name from the Supabase docs, and plain
 * server-side SUPABASE_URL / SUPABASE_*_KEY fallbacks. Returns null when
 * anything is missing or malformed (fail closed -> "not configured").
 */
export function readStudioSupabaseConfig(): StudioSupabaseConfig | null {
  const rawUrl = firstEnv("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL");
  const key = firstEnv(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_ANON_KEY",
  );
  if (!rawUrl || !key) return null;
  // Fail closed: HTTPS only (loopback HTTP for local dev) and never a
  // service-role/secret key in the publishable slot. No service-role env
  // name is ever read here, so there is no privilege-escalation path.
  if (!isAllowedStudioSupabaseConfig(rawUrl, key)) return null;
  try {
    const url = new URL(rawUrl);
    return { url: url.origin, key };
  } catch {
    return null;
  }
}

export function isStudioSupabaseConfigured(): boolean {
  return readStudioSupabaseConfig() !== null;
}

/**
 * Trusted public origin of this app (SITE_URL preferred). Used for the
 * email-confirmation redirect so it can never be influenced by request
 * headers. Returns null when unset or invalid.
 */
export function trustedStudioSiteOrigin(): string | null {
  return pickTrustedSiteOrigin(process.env.SITE_URL, process.env.NEXT_PUBLIC_SITE_URL);
}

export function studioAuthCallbackUrl(): string | null {
  const origin = trustedStudioSiteOrigin();
  return origin ? `${origin}/auth/callback` : null;
}

const KNOWN_CATALOG_KEYS: ReadonlySet<string> = new Set(
  CATALOG_WORKS.map((work) => catalogKey(work)),
);

/** Catalog keys that may appear in a personal draft, derived from the local catalog. */
export function knownCatalogKeys(): ReadonlySet<string> {
  return KNOWN_CATALOG_KEYS;
}

/**
 * Creates a per-request Supabase server client. Cookie writes go through
 * Next.js cookies(), so in route handlers refreshed sessions are persisted
 * to the response. Returns null when Supabase is not configured.
 */
export async function createStudioServerClient(): Promise<SupabaseClient | null> {
  const config = readStudioSupabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // cookies().set can throw outside a request context that allows
          // writes; route handlers allow it, other contexts must ignore it.
        }
      },
    },
  });
}

export interface StudioRpcResult {
  readonly data: unknown;
  readonly error: unknown;
}

/**
 * Calls a personal-gallery RPC and returns untyped data for schema validation.
 * The cast isolates route handlers from supabase-js generic rpc typings,
 * which depend on a generated Database type this project does not have.
 * Callers must validate `data` before forwarding anything to the client.
 */
export async function callStudioRpc(
  client: SupabaseClient,
  fn: string,
  args: Record<string, unknown>,
): Promise<StudioRpcResult> {
  const holder = client as unknown as {
    rpc(
      name: string,
      params: Record<string, unknown>,
    ): PromiseLike<{ data: unknown; error: unknown }>;
  };
  const { data, error } = await holder.rpc(fn, args);
  return { data: data ?? null, error: error ?? null };
}

export interface ValidatedStudioUser {
  readonly id: string;
  readonly email?: string;
}

/**
 * Validates the current session against the Supabase Auth server via getUser().
 * Fails closed: absent/expired session yields null; transport failures throw. Never reads user
 * metadata and never trusts an unverified cookie session.
 */
export async function getValidatedStudioUser(
  client: SupabaseClient,
): Promise<ValidatedStudioUser | null> {
  const { data, error } = await client.auth.getUser();
  if (error) {
    if (error.name === "AuthSessionMissingError" || error.status === 401) return null;
    throw new Error("Studio identity unavailable");
  }
  if (!data.user?.id) return null;
  const email = typeof data.user.email === "string" && data.user.email.length > 0
    ? data.user.email : undefined;
  return email ? { id: data.user.id, email } : { id: data.user.id };
}
