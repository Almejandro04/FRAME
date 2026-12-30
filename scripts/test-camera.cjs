// Comprobación matemática del encuadre: proyecta cada lienzo con la cámara
// real de Three.js en nueve tamaños de viewport y valida que quede dentro del
// área libre (sin invadir la ficha en escritorio ni la hoja inferior en móvil).
const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");

require.extensions[".ts"] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(result.outputText, filename);
};

(async () => {
  // Import dinámico para usar la build ESM de Three sin el aviso de require().
  const THREE = await import("three");
  const { getStationPose, getPaintingSize, ARTWORK_Z, TERRACOTTA_SPACE } = require("../src/data/terracotta.ts");
  const { WORKS } = require("../src/data/works.ts");
  const sizes = [
    [320, 687],
    [360, 800],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1024, 1366],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ];
  let count = 0;
  for (const [w, h] of sizes) {
    for (let i = 0; i < WORKS.length; i += 1) {
      const a = w / h;
      const p = getStationPose(i + 1, a, w);
      const s = getPaintingSize(WORKS[i].imageWidth, WORKS[i].imageHeight);
      const compact = w <= 900 || a < 1.25;
      const cam = new THREE.PerspectiveCamera(p.fov, a, 0.08, 120);
      cam.position.set(...p.position);
      cam.lookAt(...p.target);
      cam.filmOffset = p.filmOffset;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const art = TERRACOTTA_SPACE.artwork;
      const x = art.wallX + art.frameLift + art.paintingZ;
      const bounds = [];
      for (const y of [-1, 1]) {
        for (const z of [-1, 1]) {
          const v = new THREE.Vector3(
            x,
            art.centerY + (y * (s.height + 0.2)) / 2,
            ARTWORK_Z[i] + (z * (s.width + 0.2)) / 2,
          ).project(cam);
          bounds.push([(v.x + 1) / 2, (1 - v.y) / 2]);
        }
      }
      const xs = bounds.map((b) => b[0]);
      const ys = bounds.map((b) => b[1]);
      const plaqueStart = 1 - (Math.min(392, w * 0.3) + Math.max(20, Math.min(80, w * 0.052))) / w;
      assert(
        Math.min(...xs) > 0.015 && Math.max(...xs) < (compact ? 0.985 : plaqueStart - 0.005),
        `${w}x${h} work ${i + 1} X ${xs}`,
      );
      assert(
        Math.min(...ys) > 0.035 && Math.max(...ys) < (compact ? 0.58 : 0.925),
        `${w}x${h} work ${i + 1} Y ${ys}`,
      );
      count += 1;
    }
  }
  console.log(`${count} camera projection cases passed (4 works x 9 viewport sizes).`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
