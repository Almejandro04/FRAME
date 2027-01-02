import { NextResponse } from "next/server";
import {
  createStudioServerClient,
  isStudioSupabaseConfigured,
  trustedStudioSiteOrigin,
} from "@/lib/studio-server/server";
import { ERROR_MESSAGES, jsonNoStore } from "@/lib/studio-server/http";
import { extractAuthCode } from "@/lib/studio-server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Fixed redirect target: always /studio on the trusted configured origin
 * (or, failing that, the request origin). Query parameters such as `next`
 * are never honored, so this cannot become an open redirect.
 */
function studioRedirect(request: Request): NextResponse {
  const base = trustedStudioSiteOrigin() ?? new URL(request.url).origin;
  const response = NextResponse.redirect(new URL("/studio", base));
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/**
 * GET /auth/callback?code=...
 * Exchanges the PKCE code for a session (cookies are written by the SSR
 * client through Next.js cookies()) and redirects to /studio.
 * When Supabase is not configured this returns an explicit safe 503 instead.
 */
export async function GET(request: Request) {
  if (!isStudioSupabaseConfigured()) {
    return jsonNoStore({ configured: false, error: ERROR_MESSAGES.notConfigured }, 503);
  }

  const code = extractAuthCode(new URL(request.url).searchParams);
  if (!code) return studioRedirect(request);

  let client: Awaited<ReturnType<typeof createStudioServerClient>>;
  try {
    client = await createStudioServerClient();
  } catch {
    return studioRedirect(request);
  }
  if (!client) {
    return jsonNoStore({ configured: false, error: ERROR_MESSAGES.notConfigured }, 503);
  }

  try {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) return studioRedirect(request);
  } catch {
    return studioRedirect(request);
  }
  return studioRedirect(request);
}
