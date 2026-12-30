import * as THREE from "three";

/**
 * Texturas procedurales y deterministas (sin assets externos):
 * yeso de arcilla, piedra clara con juntas y halos de luz cálida.
 */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHex(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function configureTexture(canvas: HTMLCanvasElement, repeat: readonly [number, number], anisotropy = 8): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = anisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Ruido de valor bilineal y periódico para manchas amplias de yeso. */
function valueNoise(grid: Float32Array, cells: number, u: number, v: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x) % cells;
  const y0 = Math.floor(y) % cells;
  const x1 = (x0 + 1) % cells;
  const y1 = (y0 + 1) % cells;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = grid[y0 * cells + x0];
  const b = grid[y0 * cells + x1];
  const c = grid[y1 * cells + x0];
  const d = grid[y1 * cells + x1];
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sy;
}

export interface PlasterOptions {
  base: string;
  seed: number;
  repeat: readonly [number, number];
  variation?: number;
  blotch?: number;
  size?: number;
}

export function createPlasterTexture({
  base,
  seed,
  repeat,
  variation = 7,
  blotch = 10,
  size = 256,
}: PlasterOptions): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No se pudo crear el contexto 2D para la textura de yeso.");
  }

  const random = mulberry32(seed);
  const [r, g, b] = parseHex(base);
  const cells = 6;
  const grid = Float32Array.from({ length: cells * cells }, () => random() - 0.5);
  const image = context.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const coarse = valueNoise(grid, cells, x / size, y / size) * blotch;
      const grain = (random() - 0.5) * 2 * variation;
      const tint = (random() - 0.5) * 2.2;
      image.data[index] = clampByte(r + coarse + grain + tint);
      image.data[index + 1] = clampByte(g + coarse * 0.92 + grain * 0.96);
      image.data[index + 2] = clampByte(b + coarse * 0.86 + grain * 0.92 - tint);
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return configureTexture(canvas, repeat);
}

export interface StoneOptions {
  base: string;
  seed: number;
  repeat: readonly [number, number];
  variation?: number;
  /** Número de losas por lado dibujadas en la textura. 0 = sin juntas. */
  tiles?: number;
  veinCount?: number;
  size?: number;
}

export function createStoneTexture({
  base,
  seed,
  repeat,
  variation = 6,
  tiles = 0,
  veinCount = 0,
  size = 512,
}: StoneOptions): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No se pudo crear el contexto 2D para la textura de piedra.");
  }

  const random = mulberry32(seed);
  const [r, g, b] = parseHex(base);
  const cells = 5;
  const grid = Float32Array.from({ length: cells * cells }, () => random() - 0.5);
  const image = context.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const cloud = valueNoise(grid, cells, x / size, y / size) * 14;
      const grain = (random() - 0.5) * 2 * variation;
      const tint = (random() - 0.5) * 2;
      image.data[index] = clampByte(r + cloud + grain + tint);
      image.data[index + 1] = clampByte(g + cloud * 0.9 + grain * 0.95);
      image.data[index + 2] = clampByte(b + cloud * 0.8 + grain * 0.88 - tint);
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  // Vetas muy suaves de travertino.
  for (let i = 0; i < veinCount; i += 1) {
    const startX = random() * size;
    const startY = random() * size;
    const length = size * (0.25 + random() * 0.5);
    const angle = random() * Math.PI * 2;
    const bend = (random() - 0.5) * 90;
    const light = random() > 0.5;
    context.beginPath();
    context.moveTo(startX, startY);
    context.quadraticCurveTo(
      startX + Math.cos(angle) * length * 0.5 - Math.sin(angle) * bend,
      startY + Math.sin(angle) * length * 0.5 + Math.cos(angle) * bend,
      startX + Math.cos(angle) * length,
      startY + Math.sin(angle) * length,
    );
    context.strokeStyle = light ? "rgba(255, 250, 242, 0.16)" : "rgba(120, 96, 82, 0.09)";
    context.lineWidth = 1 + random() * 2.4;
    context.lineCap = "round";
    context.stroke();
  }

  // Juntas finas de las losas (incluye los bordes para que la repetición sea continua).
  if (tiles > 0) {
    const step = size / tiles;
    for (let i = 0; i <= tiles; i += 1) {
      const position = i * step;
      context.strokeStyle = "rgba(106, 82, 68, 0.13)";
      context.lineWidth = 2.2;
      context.beginPath();
      context.moveTo(position, 0);
      context.lineTo(position, size);
      context.moveTo(0, position);
      context.lineTo(size, position);
      context.stroke();
      context.strokeStyle = "rgba(255, 250, 242, 0.18)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(position + 2, 0);
      context.lineTo(position + 2, size);
      context.moveTo(0, position + 2);
      context.lineTo(size, position + 2);
      context.stroke();
    }
  }

  return configureTexture(canvas, repeat);
}

/** Degradado radial cálido para halos en muros, suelos y lucernarios. */
export function createGlowTexture(
  rgb: string,
  stops: readonly [number, number][] = [
    [0, 0.9],
    [0.42, 0.38],
    [1, 0],
  ],
  size = 256,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No se pudo crear el contexto 2D para el halo de luz.");
  }
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, alpha] of stops) {
    gradient.addColorStop(offset, `rgba(${rgb}, ${alpha})`);
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
