/** Chromatic identity: neutral architecture, colors derived from real local artworks. */
import type { HubPalette } from "./hubThemes";
import { getCatalogWork } from "./catalog";

// Dominant chromatic bins from original JPGs sampled at 32 x 32 (RGB 32-level bins;
// neutral, very dark and near-white pixels excluded). A live catalog will derive these on ingestion.
const WORK_COLORS: Readonly<Record<number, string>> = {436535: "#907030", 436525: "#505030", 435882: "#509090", 436529: "#f0d050"};
const WHITE: HubPalette = {
  haze: "#f7f7f7", wall: "#ffffff", wallAccent: "#eeeeee", trim: "#ffffff", floor: "#f5f5f5", ceiling: "#ffffff",
  frame: "#ededed", frameGold: "#ffffff", glow: "#ffffff", light: "#ffffff", hemiSky: "#ffffff", hemiGround: "#e0e0e0",
  horizon: ["#ffffff", "#f5f5f5", "#ebebeb"], leaf: "#dedede", pot: "#ffffff", ui: "#656565", uiInk: "#222222",
};
function mix(a: string, b: string, amount: number): string {
  const channels = (hex: string) => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
  const x=channels(a), y=channels(b);
  return "#" + x.map((v,i) => Math.round(v+(y[i]-v)*amount).toString(16).padStart(2,"0")).join("");
}
export function personalIdentityHash(orderedIds: readonly number[], galleryIdentity: string): number {
  return Array.from(`${galleryIdentity}:${orderedIds.join(",")}`).reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,17);
}
export function derivePersonalPalette(orderedIds: readonly number[], galleryIdentity: string): HubPalette {
  const colors=orderedIds.map(id=>WORK_COLORS[id]??getCatalogWork(id)?.dominantColor).filter((color): color is string => Boolean(color));
  if(!colors.length) return WHITE;
  const hash=personalIdentityHash(orderedIds,galleryIdentity);
  const primary=colors[hash%colors.length], secondary=colors[(hash+1)%colors.length];
  const accent=mix(primary,secondary,.16+(hash%43)/100);
  return {...WHITE, haze:mix("#ffffff",accent,.07), wallAccent:mix("#ffffff",accent,.28),
    floor:mix("#ffffff",accent,.09), frameGold:mix("#ffffff",accent,.22), glow:mix("#ffffff",accent,.20),
    light:mix("#ffffff",accent,.10), hemiGround:mix("#e0e0e0",accent,.17),
    horizon:["#ffffff",mix("#ffffff",accent,.09),mix("#ffffff",accent,.22)], leaf:accent,
    ui:mix("#424242",accent,.45)};
}