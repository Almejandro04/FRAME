/** Detección temprana de WebGL para decidir entre la sala 3D y el modo estático. */
export function hasWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });

    if (!context) return false;

    const gl = context as WebGL2RenderingContext | WebGLRenderingContext;
    const loseContext = gl.getExtension("WEBGL_lose_context");
    if (loseContext) loseContext.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Móvil/tableta táctil estrecha: por defecto se ofrece la vista de lectura. */
export function prefersReadingByDevice(): boolean {
  if (typeof window === "undefined") return false;
  const narrow = window.matchMedia("(max-width: 900px)").matches;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const tabletLandscape = touch && window.matchMedia("(max-width: 1100px)").matches;
  return narrow || tabletLandscape;
}
