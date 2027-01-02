import {
  callStudioRpc,
  createStudioServerClient,
  getValidatedStudioUser,
  isStudioSupabaseConfigured,
  knownCatalogKeys,
} from "@/lib/studio-server/server";
import { ERROR_MESSAGES, errorResponse, jsonNoStore } from "@/lib/studio-server/http";
import {
  isSameOriginRequest,
  matchesExpectedUserId,
  normalizeRpcDraft,
  parseDraftSaveRequest,
  readJsonBody,
  rpcErrorStatus,
} from "@/lib/studio-server/validation";
import type { SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function rpcErrorResponse(error: unknown, fallbackMessage: string) {
  const status = rpcErrorStatus(error);
  if (status === 409) return errorResponse(ERROR_MESSAGES.conflict, 409);
  if (status === 401) return errorResponse(ERROR_MESSAGES.notAuthorized, 401);
  if (status === 400) return errorResponse(ERROR_MESSAGES.invalidDraft, 400);
  return errorResponse(fallbackMessage, 502);
}

async function clientAndUser(): Promise<
  | { readonly client: SupabaseClient; readonly userId: string }
  | { readonly response: Response }
> {
  if (!isStudioSupabaseConfigured()) {
    return { response: errorResponse(ERROR_MESSAGES.draftNotConfigured, 503) };
  }
  const client = await createStudioServerClient();
  if (!client) return { response: errorResponse(ERROR_MESSAGES.draftNotConfigured, 503) };
  const user = await getValidatedStudioUser(client);
  if (!user) return { response: errorResponse(ERROR_MESSAGES.notAuthorized, 401) };
  return { client, userId: user.id };
}

/**
 * GET /api/studio
 * -> { draft: null | { title, workKeys, galleryIdentity, revision }, userId }
 * Requires a session validated with getUser(); the RPC derives the owner
 * from auth.uid(), so no owner is ever supplied by the client. The verified
 * userId comes from getUser() (never from the RPC payload) so the client
 * can check the response is scoped to its current account.
 */
export async function GET() {
  try {
    const auth = await clientAndUser();
    if ("response" in auth) return auth.response;

    const { data, error } = await callStudioRpc(auth.client, "frame_get_personal_gallery", {});
    if (error) return rpcErrorResponse(error, ERROR_MESSAGES.draftLoadFailed);
    const normalized = normalizeRpcDraft(data, knownCatalogKeys());
    if (!normalized) return errorResponse(ERROR_MESSAGES.draftLoadFailed, 502);
    return jsonNoStore({ draft: normalized.draft, userId: auth.userId });
  } catch {
    return errorResponse(ERROR_MESSAGES.draftLoadFailed, 502);
  }
}

/**
 * POST /api/studio  { title, workKeys, expectedRevision, expectedUserId }
 * Strict shape/bounds and known catalog keys are enforced before the RPC.
 * expectedUserId is only a cross-tab scope guard: it must equal the
 * getUser() id and is never used to authenticate. Optimistic-concurrency
 * conflicts (SQL 40001/23505) map to 409.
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

    const auth = await clientAndUser();
    if ("response" in auth) return auth.response;

    const parsed = parseDraftSaveRequest(body.value, knownCatalogKeys());
    if (!parsed) return errorResponse(ERROR_MESSAGES.invalidDraft, 400);
    if (!matchesExpectedUserId(parsed.expectedUserId, auth.userId)) {
      return errorResponse(ERROR_MESSAGES.notAuthorized, 403);
    }

    const { data, error } = await callStudioRpc(auth.client, "frame_save_personal_gallery", {
      p_title: parsed.title,
      p_artwork_keys: parsed.workKeys,
      p_expected_revision: parsed.expectedRevision,
    });
    if (error) return rpcErrorResponse(error, ERROR_MESSAGES.draftSaveFailed);
    const normalized = normalizeRpcDraft(data, knownCatalogKeys());
    if (!normalized) return errorResponse(ERROR_MESSAGES.draftSaveFailed, 502);
    return jsonNoStore({ draft: normalized.draft, userId: auth.userId });
  } catch {
    return errorResponse(ERROR_MESSAGES.draftSaveFailed, 502);
  }
}
