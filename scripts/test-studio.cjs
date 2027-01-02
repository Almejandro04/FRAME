// Offline tests for the local FRAME studio draft, palette, storage and navigation wiring.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const assert = require("node:assert/strict");

require.extensions[".ts"] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
        resolveJsonModule: true,
      },
    }).outputText,
    f,
  );

const S = require("../src/data/studioDraft.ts");
const R = require("../src/data/studioRemote.ts");
const T = require("../src/data/hubThemes.ts");
const Catalog = require("../src/data/catalog.ts");
const H = require("../src/data/hubState.ts");
const P = require("../src/data/personalPalette.ts");

let cases = 0;
const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

/* -------------------------------------------------------------------------- */
/* Catálogo local, claves y resolución                                        */
/* -------------------------------------------------------------------------- */

assert.equal(S.STUDIO_STORAGE_KEY, "frame:studio:draft:v1");
assert.equal(S.STUDIO_SCHEMA_VERSION, 1);
assert.equal(S.STUDIO_MAX_WORKS, 12);
assert.equal(S.STUDIO_TITLE_MIN, 1);
assert.equal(S.STUDIO_TITLE_MAX, 80);
assert.equal(S.localCatalogWorks().length, 64);
assert.equal(S.localCatalogWorks().length, Catalog.CATALOG_WORKS.length);
cases += 1;

const localKeys = Catalog.CATALOG_WORKS.map(Catalog.catalogKey);
assert.equal(new Set(localKeys).size, 64);
for (const work of Catalog.CATALOG_WORKS) {
  const key = Catalog.catalogKey(work);
  assert.match(key, /^(met|cleveland|chicago):[1-9]\d*$/);
  assert.equal(S.getLocalCatalogKey(work), key);
  assert.equal(S.getLocalCatalogWork(key), work);
  cases += 1;
}
const fabricated = {
  ...Catalog.CATALOG_WORKS[0],
  provider: "met",
  providerId: "999999999",
};
assert.equal(S.getLocalCatalogKey(fabricated), null);
assert.equal(S.getLocalCatalogWork("met:999999999"), undefined);
assert.equal(S.getLocalCatalogWork("https://example.com/art.jpg"), undefined);
cases += 3;

const [w0, w1, w2] = Catalog.CATALOG_WORKS;
const k0 = Catalog.catalogKey(w0);
const k1 = Catalog.catalogKey(w1);
const k2 = Catalog.catalogKey(w2);
assert.deepEqual(
  S.resolveStudioEntries({ workKeys: [k2, k0, k1] }).map((entry) => entry.key),
  [k2, k0, k1],
);
assert.deepEqual(
  S.resolveStudioWorks({ workKeys: [k2, k0, k1] }).map((work) => work.id),
  [w2.id, w0.id, w1.id],
);
cases += 2;

/* -------------------------------------------------------------------------- */
/* Validación del borrador, título y límites                                  */
/* -------------------------------------------------------------------------- */

assert.deepEqual(S.EMPTY_STUDIO_DRAFT, { version: 1, title: "", workKeys: [] });
assert.equal(S.titleError(""), "required");
assert.equal(S.titleError("   "), "required");
assert.equal(S.titleError("Luz"), null);
assert.equal(S.titleError("x".repeat(80)), null);
assert.equal(S.titleError("x".repeat(81)), "too_long");
assert.equal(S.titleError("<script>alert(1)</script>"), "invalid");
assert.equal(S.titleError("Obra <img src=x>"), "invalid");
assert.equal(S.titleError("Linea\nrota"), "invalid");
assert.equal(S.titleError("Control\u0000nulo"), "invalid");
assert.equal(S.titleError("Titulo\tcon tabulador"), "invalid");
cases += 9;

const validDraft = {
  version: 1,
  title: "  Cuaderno de luz  ",
  workKeys: [k1, k0],
};
assert.deepEqual(S.validateStudioDraft(validDraft), {
  version: 1,
  title: "Cuaderno de luz",
  workKeys: [k1, k0],
});
assert.deepEqual(S.validateStudioDraft(JSON.parse(S.serializeStudioDraft(validDraft))), {
  version: 1,
  title: "Cuaderno de luz",
  workKeys: [k1, k0],
});
assert.equal(S.validateStudioDraft({ ...validDraft, title: "" }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, title: "<b>x</b>" }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, title: "x".repeat(81) }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, version: 2 }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, version: "1" }), null);
assert.deepEqual(S.validateStudioDraft({ ...validDraft, extra: true }), {
  version: 1,
  title: "Cuaderno de luz",
  workKeys: [k1, k0],
}, "validation ignores unknown fields and never returns them");
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: "met:1" }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: [k0, k0] }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: ["met:999999999"] }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: ["https://example.com/a.jpg"] }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: [123] }), null);
assert.equal(S.validateStudioDraft({ ...validDraft, workKeys: new Array(13).fill("met:1") }), null);
assert.equal(S.validateStudioDraft(null), null);
assert.equal(S.validateStudioDraft([]), null);
assert.equal(S.validateStudioDraft("texto"), null);
cases += 16;

// Unknown fields are not persisted or returned.
const withExtra = S.validateStudioDraft({ ...validDraft, html: "<b>x</b>", url: "https://evil.test" });
assert.ok(withExtra);
assert.equal("html" in withExtra, false);
assert.equal("url" in withExtra, false);
cases += 1;

// The maximum of 12 works is accepted, and the 13th is rejected by validation.
const twelveKeys = localKeys.slice(0, 12);
const twelveDraft = S.validateStudioDraft({ version: 1, title: "Doce", workKeys: twelveKeys });
assert.ok(twelveDraft);
assert.equal(twelveDraft.workKeys.length, 12);
assert.equal(
  S.validateStudioDraft({ version: 1, title: "Trece", workKeys: localKeys.slice(0, 13) }),
  null,
);
cases += 2;

/* -------------------------------------------------------------------------- */
/* Operaciones de curación                                                    */
/* -------------------------------------------------------------------------- */

let draft = S.setStudioTitle(S.EMPTY_STUDIO_DRAFT, "Primera luz");
assert.equal(draft.title, "Primera luz");
assert.equal(S.setStudioTitle(draft, "Primera luz"), draft);
assert.equal(S.addStudioWork(draft, "met:999999999"), draft);
assert.equal(S.addStudioWork(draft, "https://example.com/a.jpg"), draft);
draft = S.addStudioWork(draft, k0);
draft = S.addStudioWork(draft, k1);
assert.deepEqual(draft.workKeys, [k0, k1]);
assert.equal(S.addStudioWork(draft, k0), draft);
draft = S.moveStudioWorkDown(draft, 0);
assert.deepEqual(draft.workKeys, [k1, k0]);
draft = S.moveStudioWorkUp(draft, 1);
assert.deepEqual(draft.workKeys, [k0, k1]);
assert.equal(S.moveStudioWorkUp(draft, 0), draft);
assert.equal(S.moveStudioWorkDown(draft, 1), draft);
assert.equal(S.moveStudioWorkUp(draft, -1), draft);
assert.equal(S.moveStudioWorkDown(draft, 99), draft);
assert.equal(S.moveStudioWorkUp(draft, 0.5), draft);
draft = S.addStudioWork(draft, k2);
draft = S.removeStudioWork(draft, k1);
assert.deepEqual(draft.workKeys, [k0, k2]);
assert.equal(S.removeStudioWork(draft, k1), draft);
cases += 17;

let full = { version: 1, title: "Doce", workKeys: [...twelveKeys] };
assert.equal(S.addStudioWork(full, localKeys[12]), full);
assert.equal(full.workKeys.length, 12);
assert.equal(S.removeStudioWork(full, twelveKeys[0]).workKeys.length, 11);
cases += 3;

assert.equal(S.draftsEqual(null, null), true);
assert.equal(S.draftsEqual(draft, null), false);
assert.equal(S.draftsEqual(draft, { ...draft }), true);
assert.equal(S.draftsEqual(draft, { ...draft, title: "Otra" }), false);
assert.equal(S.draftsEqual(draft, { ...draft, workKeys: [...draft.workKeys].reverse() }), false);
cases += 5;

/* -------------------------------------------------------------------------- */
/* localStorage defensivo, corrupción y cuotas                                */
/* -------------------------------------------------------------------------- */

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

const emptyStorage = memoryStorage();
assert.deepEqual(S.readStudioDraft(emptyStorage), { draft: null, status: "empty" });
const parsed = S.parseStudioDraft(S.serializeStudioDraft(validDraft));
assert.ok(parsed);
assert.equal(parsed.title, "Cuaderno de luz");
assert.deepEqual(parsed.workKeys, [k1, k0]);
assert.equal(S.parseStudioDraft(""), null);
assert.equal(S.parseStudioDraft("{"), null);
assert.equal(S.parseStudioDraft("null"), null);
assert.equal(S.parseStudioDraft("[]"), null);
assert.equal(S.parseStudioDraft("x".repeat(9000)), null);
cases += 8;

assert.equal(S.writeStudioDraft(emptyStorage, validDraft), true);
const storedRaw = emptyStorage.getItem(S.STUDIO_STORAGE_KEY);
assert.ok(storedRaw);
assert.deepEqual(Object.keys(JSON.parse(storedRaw)).sort(), ["title", "version", "workKeys"]);
const storedRead = S.readStudioDraft(emptyStorage);
assert.equal(storedRead.status, "ok");
assert.equal(storedRead.draft.title, "Cuaderno de luz");
assert.deepEqual(storedRead.draft.workKeys, [k1, k0]);
assert.equal(S.writeStudioDraft(emptyStorage, { ...validDraft, title: "" }), false);
assert.equal(emptyStorage.getItem(S.STUDIO_STORAGE_KEY), storedRaw);
assert.equal(S.clearStudioDraft(emptyStorage), true);
assert.equal(emptyStorage.getItem(S.STUDIO_STORAGE_KEY), null);
cases += 8;

// Corrupt payloads are discarded and removed from storage.
for (const corrupt of [
  "{broken",
  "{}",
  JSON.stringify({ version: 1, title: "x", workKeys: ["met:999999999"] }),
  JSON.stringify({ version: 9, title: "x", workKeys: [] }),
  JSON.stringify({ version: 1, title: "<b>x</b>", workKeys: [] }),
  JSON.stringify({ version: 1, title: "x", workKeys: [k0, k0] }),
]) {
  const storage = memoryStorage({ [S.STUDIO_STORAGE_KEY]: corrupt });
  const result = S.readStudioDraft(storage);
  assert.deepEqual(result, { draft: null, status: "invalid" });
  assert.equal(storage.getItem(S.STUDIO_STORAGE_KEY), null);
  cases += 1;
}

const unavailable = {
  getItem() {
    throw new Error("SecurityError");
  },
  setItem() {
    throw new Error("QuotaExceededError");
  },
  removeItem() {
    throw new Error("SecurityError");
  },
};
assert.deepEqual(S.readStudioDraft(null), { draft: null, status: "unavailable" });
assert.deepEqual(S.readStudioDraft(unavailable), { draft: null, status: "unavailable" });
assert.equal(S.writeStudioDraft(null, validDraft), false);
assert.equal(S.writeStudioDraft(unavailable, validDraft), false);
assert.equal(S.clearStudioDraft(null), false);
assert.equal(S.clearStudioDraft(unavailable), false);
const readableButReadOnly = {
  getItem: () => JSON.stringify(validDraft),
  removeItem: () => {
    throw new Error("SecurityError");
  },
};
assert.equal(S.readStudioDraft(readableButReadOnly).status, "ok");
cases += 9;

/* -------------------------------------------------------------------------- */
/* Identidad de galería invitada (UUID estable, clave separada)               */
/* -------------------------------------------------------------------------- */

const GUEST_UUID = "11111111-1111-4111-8111-111111111111";
const identityStorage = memoryStorage();
assert.equal(S.STUDIO_GALLERY_IDENTITY_KEY, "frame:studio:gallery-identity:v1");
assert.equal(S.readOrCreateLocalGalleryIdentity(identityStorage, () => GUEST_UUID), GUEST_UUID);
assert.equal(identityStorage.getItem(S.STUDIO_GALLERY_IDENTITY_KEY), GUEST_UUID);
assert.equal(identityStorage.getItem(S.STUDIO_STORAGE_KEY), null, "identity never reshapes the guest draft");
assert.equal(
  S.readOrCreateLocalGalleryIdentity(identityStorage, () => "22222222-2222-4222-8222-222222222222"),
  GUEST_UUID,
  "stored identity wins over a new generator",
);
const corruptIdentity = memoryStorage({ [S.STUDIO_GALLERY_IDENTITY_KEY]: "not-a-uuid" });
assert.equal(S.readOrCreateLocalGalleryIdentity(corruptIdentity, () => GUEST_UUID), GUEST_UUID);
assert.equal(corruptIdentity.getItem(S.STUDIO_GALLERY_IDENTITY_KEY), GUEST_UUID);
assert.equal(S.readOrCreateLocalGalleryIdentity(null, () => GUEST_UUID), GUEST_UUID);
assert.equal(S.readOrCreateLocalGalleryIdentity(unavailable, () => GUEST_UUID), GUEST_UUID);
assert.equal(S.isStudioUuid(GUEST_UUID), true);
assert.equal(S.isStudioUuid("frame-local"), false);
cases += 11;

/* -------------------------------------------------------------------------- */
/* Cliente remoto: sesión, alcance por usuario y arranque sin fallback        */
/* -------------------------------------------------------------------------- */

const REMOTE_USER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const REMOTE_GALLERY = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
assert.deepEqual(R.parseStudioSession({ configured: false, userId: null }), { configured: false, userId: null });
assert.equal(R.parseStudioSession({ configured: true, userId: "nope" }), null);
assert.equal(R.parseRemoteDraftResponse({ draft: null, userId: REMOTE_USER }, REMOTE_USER).draft, null);
assert.equal(
  R.parseRemoteDraftResponse(
    { draft: { title: "Sala", workKeys: [k0], galleryIdentity: REMOTE_GALLERY, revision: 1 }, userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
    REMOTE_USER,
  ),
  null,
  "remote drafts scoped to another account are rejected",
);
assert.deepEqual(R.resolveStudioBoot({ configured: true, userId: REMOTE_USER }, null), { kind: "error" });
assert.deepEqual(R.resolveStudioBoot({ configured: false, userId: null }, null), { kind: "guest" });
assert.equal(R.isCurrentStudioRequest(2, 1, REMOTE_USER, REMOTE_USER), false);
assert.equal(R.isCurrentStudioRequest(2, 2, REMOTE_USER, REMOTE_USER), true);
cases += 8;

/* -------------------------------------------------------------------------- */
/* Paleta neutra y adaptada, identidad estable                                */
/* -------------------------------------------------------------------------- */

const emptyTheme = S.buildStudioPersonalTheme(S.EMPTY_STUDIO_DRAFT);
assert.equal(emptyTheme.id, T.EMPTY_PERSONAL_THEME.id);
assert.deepEqual(emptyTheme.workIds, []);
assert.equal(emptyTheme.palette.wall, "#ffffff");
assert.equal(emptyTheme.palette.ceiling, "#ffffff");
assert.equal(emptyTheme.palette.haze, "#f7f7f7");
assert.equal(emptyTheme.palette.uiInk, "#222222");
assert.deepEqual(emptyTheme.palette, P.derivePersonalPalette([], T.PERSONAL_GALLERY_IDENTITY));
assert.deepEqual(S.buildStudioPersonalTheme(S.EMPTY_STUDIO_DRAFT).palette, emptyTheme.palette);
cases += 8;

const curated = { version: 1, title: "Cuaderno de luz", workKeys: [k1, k0] };
const curatedTheme = S.buildStudioPersonalTheme(curated);
assert.deepEqual(curatedTheme.workIds, [w1.id, w0.id]);
assert.deepEqual(curatedTheme.palette, P.derivePersonalPalette([w1.id, w0.id], T.PERSONAL_GALLERY_IDENTITY));
assert.notDeepEqual(curatedTheme.palette, emptyTheme.palette);
assert.equal(curatedTheme.palette.wall, "#ffffff", "museum walls stay neutral porcelain");
assert.notEqual(curatedTheme.id, emptyTheme.id);
assert.equal(S.buildStudioPersonalTheme({ ...curated, title: "Otro nombre" }).id, curatedTheme.id, "identity ignores the title");
assert.deepEqual(
  S.buildStudioPersonalTheme({ workKeys: [k1, k0] }).palette,
  S.buildStudioPersonalTheme({ workKeys: [k1, k0] }).palette,
);
// A remote/gallery-specific identity changes the derived theme id and palette;
// an empty draft stays white under every identity.
const remoteIdentityTheme = S.buildStudioPersonalTheme(curated, REMOTE_GALLERY);
assert.notEqual(remoteIdentityTheme.id, curatedTheme.id);
assert.equal(S.buildStudioPersonalTheme(S.EMPTY_STUDIO_DRAFT, REMOTE_GALLERY).palette.wall, "#ffffff");
assert.deepEqual(S.buildStudioPersonalTheme(S.EMPTY_STUDIO_DRAFT, GUEST_UUID).palette, emptyTheme.palette);
const reversedTheme = S.buildStudioPersonalTheme({ version: 1, title: "Cuaderno de luz", workKeys: [k0, k1] });
assert.notEqual(reversedTheme.id, curatedTheme.id);
assert.notDeepEqual(reversedTheme.palette, curatedTheme.palette);
cases += 9;

// Invalid keys in an unvalidated shape never become ghost works.
const mixedTheme = S.buildStudioPersonalTheme({ workKeys: [k0, "met:999999999", k0] });
assert.deepEqual(mixedTheme.workIds, [w0.id]);
cases += 1;

/* -------------------------------------------------------------------------- */
/* Integración con el Atrio, puertas y vista previa controlada                */
/* -------------------------------------------------------------------------- */

for (let seed = 0; seed < 32; seed += 1) {
  const defaultDoors = T.buildHubDoors(seed, "cielo");
  assert.equal(defaultDoors[0].theme.id, T.EMPTY_PERSONAL_THEME.id);
  assert.deepEqual(defaultDoors[0].theme.workIds, []);
  assert.equal(defaultDoors[0].theme.palette.wall, "#ffffff");
  const personalDoors = T.buildHubDoors(seed, "cielo", undefined, curatedTheme);
  assert.equal(personalDoors.length, 4);
  assert.equal(personalDoors[0].theme, curatedTheme);
  assert.deepEqual(personalDoors[0].theme.workIds, [w1.id, w0.id]);
  assert.equal(personalDoors[1].theme.id, defaultDoors[1].theme.id);
  assert.equal(personalDoors[2].theme.id, defaultDoors[2].theme.id);
  assert.equal(personalDoors[3].theme.id, defaultDoors[3].theme.id);
  cases += 1;
}

const doorsEmpty = T.buildHubDoors(7, "", undefined, emptyTheme);
const fallbackEmpty = H.buildFallbackState(doorsEmpty, 0, 0);
assert.equal(fallbackEmpty.mode, "corridor");
assert.equal(fallbackEmpty.activeWorks.length, 0);
assert.equal(fallbackEmpty.activeDoor.palette.wall, "#ffffff");
assert.equal(fallbackEmpty.activeDoor.kicker, "Norte · Mi galería");

const doorsCurated = T.buildHubDoors(7, "", undefined, curatedTheme);
const fallbackCurated = H.buildFallbackState(doorsCurated, 0, 0);
assert.deepEqual(fallbackCurated.activeWorks.map((work) => work.id), [w1.id, w0.id]);
assert.equal(fallbackCurated.activeDoor.themeId, curatedTheme.id);
assert.notDeepEqual(fallbackCurated.activeDoor.palette, fallbackEmpty.activeDoor.palette);
cases += 8;

// Controlled preview URL parsing keeps other params harmless.
assert.equal(S.isStudioPreviewSearch("?mi-galeria=1"), true);
assert.equal(S.isStudioPreviewSearch("?mi-galeria=1&vista=estatica"), true);
assert.equal(S.isStudioPreviewSearch("?semilla=12&mi-galeria=1&q=flores"), true);
assert.equal(S.isStudioPreviewSearch(""), false);
assert.equal(S.isStudioPreviewSearch("?mi-galeria=0"), false);
assert.equal(S.isStudioPreviewSearch("?mi-galeria=true"), false);
assert.equal(S.isStudioPreviewSearch("?vista=estatica"), false);
assert.equal(S.isStudioPreviewSearch("?mi-galeria=1&mi-galeria=0"), false);
cases += 9;

/* -------------------------------------------------------------------------- */
/* Cableado de la interfaz: entrada, estudio y fallback                       */
/* -------------------------------------------------------------------------- */

const hubShell = read("src/components/hub/HubShell.tsx");
assert.match(hubShell, /fetchStudioSession\(\)/);
assert.match(hubShell, /fetchRemoteStudioDraft\(session\.userId\)/);
assert.match(hubShell, /readStudioDraft\(window\.localStorage\)/);
assert.match(hubShell, /buildStudioPersonalTheme\(storedDraft, guestIdentity\)/);
assert.match(hubShell, /buildStudioPersonalTheme\(remoteDraft, remote\.draft\.galleryIdentity\)/);
assert.match(hubShell, /EMPTY_PERSONAL_THEME/);
assert.match(hubShell, /personalSource === "error"/);
assert.match(hubShell, /isStudioPreviewSearch\(window\.location\.search\)/);
assert.match(hubShell, /buildHubDoors\(discoverySeed, appliedQuery, museumSearch\.data\.works, personalTheme\)/);
assert.match(hubShell, /const startPhase: HubPhase = preview \? "corridor" : "intro"/);
assert.match(hubShell, /HubFallback/);
assert.match(hubShell, /localStorage/);
cases += 12;

const studioShell = read("src/components/studio/StudioShell.tsx");
const studioCss = read("src/components/studio/StudioShell.module.css");
const studioPage = read("src/app/studio/page.tsx");
assert.match(studioShell, /href="\/\?mi-galeria=1"/);
assert.match(studioShell, /href="\/\?mi-galeria=1&vista=estatica"/);
assert.match(studioShell, /Guardado en este navegador/);
assert.match(studioShell, /Guardado en tu cuenta/);
assert.match(studioShell, /fetchStudioSession\(\)/);
assert.match(studioShell, /fetchRemoteStudioDraft\(userId\)/);
assert.match(studioShell, /saveRemoteStudioDraft\(/);
assert.match(studioShell, /expectedUserId: userId/);
assert.match(studioShell, /isCurrentStudioRequest\(/);
assert.match(studioShell, /account\?\.configured/);
assert.match(studioShell, /type="password"/);
assert.match(studioShell, /Importar borrador guardado en este navegador/);
assert.match(studioShell, /Volver a cargar el borrador guardado/);
assert.match(studioShell, /Guardar y recorrer/);
assert.match(studioShell, /router\.push\(href\)/);
assert.match(studioShell, /readStudioDraft\(browserStorage\(\)\)/);
assert.match(studioShell, /writeStudioDraft\(browserStorage\(\), clean\)/);
assert.match(studioShell, /if \(!hydrated \|\| userRef\.current\) return false;/, "authenticated drafts never reach localStorage");
assert.match(studioShell, /STUDIO_MAX_WORKS/);
assert.match(studioShell, /useMuseumResults/);
assert.match(studioShell, /getLocalCatalogKey\(work\)/);
assert.match(studioShell, /<label htmlFor="gallery-title"/);
assert.match(studioShell, /aria-label=\{`Subir /);
assert.match(studioShell, /aria-label=\{`Bajar /);
assert.match(studioShell, /aria-label=\{`Quitar /);
assert.match(studioShell, /role="status"/);
assert.match(studioShell, /aria-live="polite"/);
assert.match(studioShell, /type="search"/);
assert.match(studioShell, /<HallPreview/);
assert.match(studioPage, /<SiteHeader active="estudio" \/>/);
assert.match(studioPage, /<StudioShell \/>/);
assert.match(studioPage, /<SiteFooter \/>/);
assert.match(studioCss, /#faf9f7/);
assert.match(studioCss, /#222220/);
assert.match(studioCss, /#e4e1dc/);
assert.match(studioCss, /prefers-reduced-motion/);
assert.match(studioCss, /@media \(max-width: 520px\)/);
assert.match(studioCss, /\.accountPanel/);
assert.match(studioCss, /\.authInput/);
cases += 39;

console.log(`FRAME studio: ${cases} offline cases passed (draft, limits, storage, palette, Atrium and preview wiring).`);
