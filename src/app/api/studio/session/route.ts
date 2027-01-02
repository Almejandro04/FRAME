import {
  createStudioServerClient,
  getValidatedStudioUser,
  isStudioSupabaseConfigured,
  studioAuthCallbackUrl,
} from "@/lib/studio-server/server";
import { ERROR_MESSAGES, errorResponse, jsonNoStore } from "@/lib/studio-server/http";
import {
  isSameOriginRequest,
  parseSessionRequest,
  readJsonBody,
} from "@/lib/studio-server/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/studio/session
 * -> { configured: boolean, userId: string | null, email?: string }
 * When Supabase is not configured this stays local-only for the editor:
 * configured:false and no user, with HTTP 200 so the client can fall back.
 */
export async function GET() {
  if (!isStudioSupabaseConfigured()) {
    return jsonNoStore({ configured: false, userId: null });
  }
  try {
    const client = await createStudioServerClient();
    if (!client) return jsonNoStore({ configured: false, userId: null });
    const user = await getValidatedStudioUser(client);
    if (!user) return jsonNoStore({ configured: true, userId: null });
    return jsonNoStore({
      configured: true,
      userId: user.id,
      ...(user.email ? { email: user.email } : {}),
    });
  } catch {
    return errorResponse(ERROR_MESSAGES.internal, 503);
  }
}

/**
 * POST /api/studio/session  { action: "signin" | "signup" | "signout", email?, password? }
 * Same-origin JSON only (CSRF protection). Generic errors, no tokens or raw
 * provider messages in responses, and the signup response never echoes the
 * email. Email confirmation redirects to the trusted configured site origin.
 */
export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request.headers.get("origin"), request.url, request.headers.get("host"))) {
      return errorResponse(ERROR_MESSAGES.invalidRequest, 403);
    }
    const body = await readJsonBody(request);
    if (!body.ok) {
      return errorResponse(
        ERROR_MESSAGES.invalidRequest,
        body.reason === "too-large" ? 413 : 400,
      );
    }
    const parsed = parseSessionRequest(body.value);
    if (!parsed) return errorResponse(ERROR_MESSAGES.invalidRequest, 400);

    if (!isStudioSupabaseConfigured()) {
      return errorResponse(ERROR_MESSAGES.notConfigured, 503);
    }
    const client = await createStudioServerClient();
    if (!client) return errorResponse(ERROR_MESSAGES.notConfigured, 503);

    if (parsed.action === "signout") {
      const { error } = await client.auth.signOut();
      if (error) return errorResponse(ERROR_MESSAGES.signoutFailed, 500);
      return jsonNoStore({ configured: true, userId: null });
    }

    if (parsed.action === "signin") {
      const { error } = await client.auth.signInWithPassword({
        email: parsed.email,
        password: parsed.password,
      });
      if (error) return errorResponse(ERROR_MESSAGES.credentials, 401);
      const user = await getValidatedStudioUser(client);
      if (!user) return errorResponse(ERROR_MESSAGES.credentials, 401);
      return jsonNoStore({
        configured: true,
        userId: user.id,
        ...(user.email ? { email: user.email } : {}),
      });
    }

    // signup: confirmation link must go to the trusted configured origin.
    const emailRedirectTo = studioAuthCallbackUrl();
    if (!emailRedirectTo) return errorResponse(ERROR_MESSAGES.notConfigured, 503);

    const { data, error } = await client.auth.signUp({
      email: parsed.email,
      password: parsed.password,
      options: { emailRedirectTo },
    });
    if (error) return errorResponse(ERROR_MESSAGES.signupFailed, 400);

    // Never echo the email on signup. Only an already-established session
    // (data.session present) exposes a user id; confirmation-pending is null.
    if (data.session) {
      const user = await getValidatedStudioUser(client);
      return jsonNoStore({ configured: true, userId: user?.id ?? null });
    }
    return jsonNoStore({ configured: true, userId: null });
  } catch {
    return errorResponse(ERROR_MESSAGES.internal, 500);
  }
}
