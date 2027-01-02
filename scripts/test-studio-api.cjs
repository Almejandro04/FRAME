const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

// Transpile-on-require for the pure validation module (no Next/Supabase imports).
require.extensions[".ts"] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    }).outputText,
    f,
  );

const V = require("../src/lib/studio-server/validation.ts");
const C = require("../src/data/catalog.ts");
const R = require("../src/data/studioRemote.ts");

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const GALLERY_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const knownKeys = new Set(C.CATALOG_WORKS.map(C.catalogKey));
const [firstKey, secondKey] = [...knownKeys].slice(0, 2);

(async () => {
  // --- Content-Type enforcement -------------------------------------------
  assert.equal(V.isJsonContentType("application/json"), true);
  assert.equal(V.isJsonContentType("application/json; charset=utf-8"), true);
  assert.equal(V.isJsonContentType("Application/JSON"), true);
  assert.equal(V.isJsonContentType("text/plain"), false);
  assert.equal(V.isJsonContentType("application/jsonx"), false);
  assert.equal(V.isJsonContentType(null), false);
  assert.equal(V.isJsonContentType(""), false);

  // --- Same-origin (CSRF) enforcement --------------------------------------
  assert.equal(V.isSameOriginRequest("http://localhost:3000", "http://localhost:3000/api/studio/session"), true);
  assert.equal(V.isSameOriginRequest("https://frame.example", "https://frame.example/api/studio"), true);
  assert.equal(V.isSameOriginRequest("https://evil.example", "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest("https://frame.example:8443", "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest("http://frame.example", "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest(null, "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest("null", "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest("not a url", "https://frame.example/api/studio"), false);
  assert.equal(V.isSameOriginRequest("https://frame.example", "not a url"), false);
  // Next.js may normalize the request URL host; the received Host header still counts.
  assert.equal(V.isSameOriginRequest("http://127.0.0.1:3000", "http://localhost:3000/api/studio", "127.0.0.1:3000"), true);
  assert.equal(V.isSameOriginRequest("https://evil.example", "http://localhost:3000/api/studio", "127.0.0.1:3000"), false);
  assert.equal(V.isSameOriginRequest("http://127.0.0.1:9999", "http://localhost:3000/api/studio", "127.0.0.1:3000"), false);

  // --- Session request schema ----------------------------------------------
  assert.deepEqual(
    V.parseSessionRequest({ action: "signin", email: "  User@Example.com ", password: "secret1" }),
    { action: "signin", email: "user@example.com", password: "secret1" },
  );
  assert.deepEqual(
    V.parseSessionRequest({ action: "signup", email: "a@b.co", password: "secret1" }),
    { action: "signup", email: "a@b.co", password: "secret1" },
  );
  assert.deepEqual(V.parseSessionRequest({ action: "signout" }), { action: "signout" });
  assert.equal(V.parseSessionRequest({ action: "signout", email: "a@b.co" }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", email: "a@b.co" }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", password: "secret1" }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", email: "not-an-email", password: "secret1" }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", email: "a@b.co", password: "short" }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", email: "a@b.co", password: "x".repeat(129) }), null);
  assert.equal(V.parseSessionRequest({ action: "signin", email: "a@b.co", password: "secret1", ownerId: "x" }), null);
  assert.equal(V.parseSessionRequest({ action: "login", email: "a@b.co", password: "secret1" }), null);
  assert.equal(V.parseSessionRequest(null), null);
  assert.equal(V.parseSessionRequest(["signin"]), null);
  assert.equal(V.parseSessionRequest({ action: 42 }), null);

  // --- Draft save schema (expectedUserId is a required scope guard) ----------
  assert.deepEqual(
    V.parseDraftSaveRequest(
      { title: "  Mi sala  ", workKeys: [firstKey, secondKey], expectedRevision: 3, expectedUserId: USER_ID },
      knownKeys,
    ),
    { title: "Mi sala", workKeys: [firstKey, secondKey], expectedRevision: 3, expectedUserId: USER_ID },
  );
  assert.deepEqual(
    V.parseDraftSaveRequest({ title: "Vacía", workKeys: [], expectedRevision: 0, expectedUserId: USER_ID.toUpperCase() }, knownKeys),
    { title: "Vacía", workKeys: [], expectedRevision: 0, expectedUserId: USER_ID },
  );
  const save = (patch) => V.parseDraftSaveRequest({ title: "X", workKeys: [], expectedRevision: 0, expectedUserId: USER_ID, ...patch }, knownKeys);
  assert.equal(save({ expectedUserId: undefined }), null);
  assert.equal(V.parseDraftSaveRequest({ title: "X", workKeys: [], expectedRevision: 0 }, knownKeys), null);
  assert.equal(save({ expectedUserId: "not-a-uuid" }), null);
  assert.equal(save({ expectedUserId: 42 }), null);
  assert.equal(save({ workKeys: ["met:999999999"] }), null);
  assert.equal(save({ workKeys: [firstKey, firstKey] }), null);
  assert.equal(save({ workKeys: Array.from({ length: 13 }, () => firstKey) }), null);
  assert.equal(save({ title: "   " }), null);
  assert.equal(save({ title: "x".repeat(81) }), null);
  assert.equal(save({ title: "<b>" }), null);
  // Title parity with the local editor and SQL: every control char is rejected.
  assert.equal(save({ title: "a\u0001b" }), null);
  assert.equal(save({ title: "a\tb" }), null);
  assert.equal(save({ title: "a\nb" }), null);
  assert.equal(save({ title: "a\rb" }), null);
  assert.equal(save({ title: "a\u007fb" }), null);
  assert.equal(save({ expectedRevision: -1 }), null);
  assert.equal(save({ expectedRevision: 1.5 }), null);
  assert.equal(save({ expectedRevision: "0" }), null);
  assert.equal(V.parseDraftSaveRequest({ title: "X", workKeys: [] }, knownKeys), null);
  assert.equal(save({ ownerId: "u1" }), null);
  assert.equal(V.parseDraftSaveRequest(null, knownKeys), null);

  // --- Session guard: expectedUserId must equal the verified getUser() id ----
  assert.equal(V.matchesExpectedUserId(USER_ID, USER_ID), true);
  assert.equal(V.matchesExpectedUserId(USER_ID.toUpperCase(), USER_ID), true);
  assert.equal(V.matchesExpectedUserId(USER_ID, OTHER_USER_ID), false);
  assert.equal(V.matchesExpectedUserId(USER_ID, null), false);
  assert.equal(V.matchesExpectedUserId(null, USER_ID), false);
  assert.equal(V.matchesExpectedUserId("nope", USER_ID), false);

  // --- RPC output normalization (only required fields survive) ---------------
  assert.deepEqual(V.normalizeRpcDraft(null, knownKeys), { draft: null });
  assert.deepEqual(V.normalizeRpcDraft([], knownKeys), { draft: null });
  assert.deepEqual(V.normalizeRpcDraft({ draft: null }, knownKeys), { draft: null });
  assert.deepEqual(
    V.normalizeRpcDraft(
      { title: "Mi sala", workKeys: [firstKey], galleryIdentity: "frame:u1", revision: 2, owner_id: "secret" },
      knownKeys,
    ),
    { draft: { title: "Mi sala", workKeys: [firstKey], galleryIdentity: "frame:u1", revision: 2 } },
  );
  assert.deepEqual(
    V.normalizeRpcDraft(
      [{ title: "Snake", artwork_keys: [secondKey], gallery_identity: "frame:u2", revision: 1 }],
      knownKeys,
    ),
    { draft: { title: "Snake", workKeys: [secondKey], galleryIdentity: "frame:u2", revision: 1 } },
  );
  assert.equal(
    V.normalizeRpcDraft({ title: "X", workKeys: ["met:nope"], galleryIdentity: "g", revision: 1 }, knownKeys),
    null,
  );
  assert.equal(
    V.normalizeRpcDraft({ title: "X", workKeys: [], galleryIdentity: "", revision: 1 }, knownKeys),
    null,
  );
  assert.equal(
    V.normalizeRpcDraft({ title: "X", workKeys: [], galleryIdentity: "g", revision: 1.2 }, knownKeys),
    null,
  );
  assert.equal(
    V.normalizeRpcDraft(
      [
        { title: "X", workKeys: [], galleryIdentity: "g", revision: 1 },
        { title: "Y", workKeys: [], galleryIdentity: "g", revision: 1 },
      ],
      knownKeys,
    ),
    null,
  );
  assert.equal(V.normalizeRpcDraft("garbage", knownKeys), null);

  // --- RPC error -> HTTP status mapping --------------------------------------
  assert.equal(V.classifyRpcErrorCode("40001"), 409);
  assert.equal(V.classifyRpcErrorCode("23505"), 409);
  assert.equal(V.classifyRpcErrorCode("28000"), 401);
  assert.equal(V.classifyRpcErrorCode("42501"), 401);
  assert.equal(V.classifyRpcErrorCode("23514"), 400);
  assert.equal(V.classifyRpcErrorCode("22P02"), 400);
  assert.equal(V.classifyRpcErrorCode("22001"), 400);
  assert.equal(V.classifyRpcErrorCode("XX000"), 502);
  assert.equal(V.classifyRpcErrorCode(undefined), 502);
  assert.equal(V.rpcErrorStatus({ code: "40001", message: "raw db detail" }), 409);
  assert.equal(V.rpcErrorStatus(null), 502);

  // --- Auth callback code extraction (code only, never `next`) ---------------
  assert.equal(V.extractAuthCode(new URLSearchParams("code=abc123")), "abc123");
  assert.equal(V.extractAuthCode(new URLSearchParams("code=abc&next=https://evil.example")), "abc");
  assert.equal(V.extractAuthCode(new URLSearchParams("next=/studio")), null);
  assert.equal(V.extractAuthCode(new URLSearchParams("code=")), null);
  assert.equal(V.extractAuthCode(new URLSearchParams("code=abc&error=access_denied")), null);
  assert.equal(V.extractAuthCode(new URLSearchParams("code=" + "x".repeat(513))), null);
  assert.equal(V.extractAuthCode(new URLSearchParams("code=a%20b")), null);

  // --- Trusted site origin -----------------------------------------------------
  assert.equal(V.trustedSiteOrigin("https://frame.example"), "https://frame.example");
  assert.equal(V.trustedSiteOrigin("https://frame.example/"), "https://frame.example");
  assert.equal(V.trustedSiteOrigin("http://localhost:3000"), "http://localhost:3000");
  assert.equal(V.trustedSiteOrigin("https://user:pass@frame.example"), null);
  assert.equal(V.trustedSiteOrigin("https://frame.example?next=https://evil.example"), null);
  assert.equal(V.trustedSiteOrigin("https://frame.example#frag"), null);
  assert.equal(V.trustedSiteOrigin("javascript:alert(1)"), null);
  assert.equal(V.trustedSiteOrigin("not a url"), null);
  assert.equal(V.trustedSiteOrigin(""), null);
  assert.equal(V.trustedSiteOrigin(undefined), null);
  assert.equal(V.pickTrustedSiteOrigin("https://a.example", "https://b.example"), "https://a.example");
  assert.equal(V.pickTrustedSiteOrigin(undefined, "https://b.example"), "https://b.example");
  // A configured-but-invalid value fails closed instead of silently falling back.
  assert.equal(V.pickTrustedSiteOrigin("https://a.example?x=1", "https://b.example"), null);

  // --- Bounded JSON body reading -----------------------------------------------
  const jsonRequest = (body, headers = {}) =>
    new Request("http://localhost:3000/api/studio/session", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  assert.deepEqual(await V.readJsonBody(jsonRequest({ action: "signout" })), {
    ok: true,
    value: { action: "signout" },
  });
  assert.deepEqual(
    await V.readJsonBody(new Request("http://localhost:3000/x", { method: "POST", body: "hello" })),
    { ok: false, reason: "content-type" },
  );
  assert.deepEqual(await V.readJsonBody(jsonRequest("{not json")), {
    ok: false,
    reason: "invalid-json",
  });
  assert.deepEqual(await V.readJsonBody(jsonRequest({ data: "x".repeat(200) }), 32), {
    ok: false,
    reason: "too-large",
  });
  assert.deepEqual(
    await V.readJsonBody(jsonRequest({ a: 1 }, { "content-length": "999999" }), 32),
    { ok: false, reason: "too-large" },
  );

  // --- Supabase config guard: HTTPS/loopback only, no secret keys -------------
  assert.equal(V.isLoopbackHostname("localhost"), true);
  assert.equal(V.isLoopbackHostname("127.0.0.1"), true);
  assert.equal(V.isLoopbackHostname("::1"), true);
  assert.equal(V.isLoopbackHostname("example.com"), false);
  assert.equal(V.isAllowedStudioSupabaseUrl("https://abc.supabase.co"), true);
  assert.equal(V.isAllowedStudioSupabaseUrl("http://abc.supabase.co"), false);
  assert.equal(V.isAllowedStudioSupabaseUrl("http://localhost:54321"), true);
  assert.equal(V.isAllowedStudioSupabaseUrl("http://127.0.0.1:54321"), true);
  assert.equal(V.isAllowedStudioSupabaseUrl("http://[::1]:54321"), true);
  assert.equal(V.isAllowedStudioSupabaseUrl("ftp://localhost:54321"), false);
  assert.equal(V.isAllowedStudioSupabaseUrl("https://user:pass@abc.supabase.co"), false);
  assert.equal(V.isServiceRoleOrSecretKey("sb_secret_abc123"), true);
  assert.equal(V.isServiceRoleOrSecretKey("sb_publishable_abc123"), false);
  const b64url = (text) => Buffer.from(text, "utf8").toString("base64url");
  const jwtForRole = (role) => `${b64url(JSON.stringify({ alg: "HS256" }))}.${b64url(JSON.stringify({ role }))}.signature`;
  assert.equal(V.isServiceRoleOrSecretKey(jwtForRole("service_role")), true);
  assert.equal(V.isServiceRoleOrSecretKey(jwtForRole("anon")), false);
  assert.equal(V.isAllowedStudioSupabaseConfig("https://abc.supabase.co", "sb_publishable_abc123"), true);
  assert.equal(V.isAllowedStudioSupabaseConfig("https://abc.supabase.co", jwtForRole("anon")), true);
  assert.equal(V.isAllowedStudioSupabaseConfig("https://abc.supabase.co", "sb_secret_abc123"), false);
  assert.equal(V.isAllowedStudioSupabaseConfig("http://abc.supabase.co", "sb_publishable_abc123"), false);
  assert.equal(V.isAllowedStudioSupabaseConfig("http://localhost:54321", "sb_publishable_abc123"), true);

  // --- Remote client: session guard, scoped drafts, stale responses -----------
  assert.deepEqual(R.parseStudioSession({ configured: false, userId: null }), { configured: false, userId: null });
  assert.deepEqual(
    R.parseStudioSession({ configured: true, userId: USER_ID.toUpperCase(), email: "User@Example.com" }),
    { configured: true, userId: USER_ID, email: "user@example.com" },
  );
  assert.equal(R.parseStudioSession({ configured: false, userId: USER_ID }), null);
  assert.equal(R.parseStudioSession({ configured: true, userId: "nope" }), null);
  assert.equal(R.parseStudioSession({ userId: null }), null);

  const remoteDraft = { title: "Mi sala", workKeys: [firstKey], galleryIdentity: GALLERY_ID, revision: 2 };
  assert.deepEqual(R.parseRemoteDraftResponse({ draft: remoteDraft, userId: USER_ID }, USER_ID), {
    userId: USER_ID,
    draft: remoteDraft,
  });
  assert.deepEqual(R.parseRemoteDraftResponse({ draft: null, userId: USER_ID }, USER_ID), { userId: USER_ID, draft: null });
  assert.equal(R.parseRemoteDraftResponse({ draft: remoteDraft, userId: OTHER_USER_ID }, USER_ID), null);
  assert.equal(R.parseRemoteDraftResponse({ draft: { ...remoteDraft, title: "a\tb" }, userId: USER_ID }, USER_ID), null);
  assert.equal(R.parseRemoteDraftResponse({ draft: { ...remoteDraft, workKeys: ["met:999999999"] }, userId: USER_ID }, USER_ID), null);
  assert.equal(R.parseRemoteDraftResponse({ draft: { ...remoteDraft, revision: 0 }, userId: USER_ID }, USER_ID), null);

  // Boot decision: guest only when unconfigured/unauthenticated; remote
  // failures fail closed instead of falling back to a local draft.
  assert.deepEqual(R.resolveStudioBoot(null, null), { kind: "error" });
  assert.deepEqual(R.resolveStudioBoot({ configured: false, userId: null }, null), { kind: "guest" });
  assert.deepEqual(R.resolveStudioBoot({ configured: true, userId: null }, null), { kind: "guest" });
  assert.deepEqual(
    R.resolveStudioBoot({ configured: true, userId: USER_ID }, { userId: USER_ID, draft: remoteDraft }),
    { kind: "remote", draft: remoteDraft },
  );
  assert.deepEqual(R.resolveStudioBoot({ configured: true, userId: USER_ID }, null), { kind: "error" });
  assert.deepEqual(
    R.resolveStudioBoot({ configured: true, userId: USER_ID }, { userId: OTHER_USER_ID, draft: remoteDraft }),
    { kind: "error" },
  );

  // Stale-response guard: generation bumps and account switches invalidate.
  assert.equal(R.isCurrentStudioRequest(3, 3, USER_ID, USER_ID), true);
  assert.equal(R.isCurrentStudioRequest(4, 3, USER_ID, USER_ID), false);
  assert.equal(R.isCurrentStudioRequest(3, 3, OTHER_USER_ID, USER_ID), false);
  assert.equal(R.isCurrentStudioRequest(3, 3, null, null), true);
  assert.equal(R.isCurrentStudioRequest(3, 3, null, USER_ID), false);

  const jsonResponse = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

  // Save sends expectedRevision + expectedUserId and accepts a scoped reply.
  let captured = null;
  const saved = await R.saveRemoteStudioDraft(
    { title: "Mi sala", workKeys: [firstKey], expectedRevision: 2, expectedUserId: USER_ID },
    async (url, init) => {
      captured = { url, init };
      return jsonResponse(200, { draft: { ...remoteDraft, revision: 3 }, userId: USER_ID });
    },
  );
  assert.equal(saved.draft.revision, 3);
  assert.equal(captured.url, "/api/studio");
  assert.deepEqual(JSON.parse(captured.init.body), {
    title: "Mi sala",
    workKeys: [firstKey],
    expectedRevision: 2,
    expectedUserId: USER_ID,
  });

  // A reply scoped to another account is rejected (no silent fallback save).
  await assert.rejects(
    R.saveRemoteStudioDraft(
      { title: "Mi sala", workKeys: [firstKey], expectedRevision: 2, expectedUserId: USER_ID },
      async () => jsonResponse(200, { draft: remoteDraft, userId: OTHER_USER_ID }),
    ),
    (error) => error instanceof R.StudioRemoteError,
  );
  await assert.rejects(
    R.fetchRemoteStudioDraft(USER_ID, async () => jsonResponse(200, { draft: remoteDraft, userId: OTHER_USER_ID })),
    (error) => error instanceof R.StudioRemoteError,
  );

  // Conflicts surface distinctly so the UI can offer explicit reloading.
  await assert.rejects(
    R.saveRemoteStudioDraft(
      { title: "Mi sala", workKeys: [firstKey], expectedRevision: 1, expectedUserId: USER_ID },
      async () => jsonResponse(409, { error: "El borrador cambió en otro lugar. Vuelve a cargarlo antes de guardar." }),
    ),
    (error) => error instanceof R.StudioRemoteError && error.isConflict,
  );

  // Session fetch: unconfigured is a valid guest state; network failure throws.
  assert.deepEqual(
    await R.fetchStudioSession(async () => jsonResponse(200, { configured: false, userId: null })),
    { configured: false, userId: null },
  );
  await assert.rejects(
    R.fetchStudioSession(async () => { throw new Error("network down"); }),
    (error) => error instanceof R.StudioRemoteError,
  );

  // Delayed response arriving after an account switch is stale and discarded
  // by the generation/uid guard the components apply to every response.
  let generation = 1;
  const requestGeneration = generation;
  const pending = R.fetchRemoteStudioDraft(USER_ID, async () => jsonResponse(200, { draft: remoteDraft, userId: USER_ID }));
  generation += 1;
  const late = await pending;
  assert.equal(late.userId, USER_ID);
  assert.equal(R.isCurrentStudioRequest(generation, requestGeneration, OTHER_USER_ID, USER_ID), false);

  console.log(
    "Studio API: content-type/origin enforcement, session & draft schemas, RPC normalization, error mapping, callback code and trusted-origin checks passed.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
