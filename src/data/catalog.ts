import seed from "./catalogSeed.json";
import { WORKS, type Artwork } from "./works";

export type CatalogProvider = "met" | "cleveland" | "chicago";
export const CURATED_WORKS = seed.works as readonly Artwork[];
export const CATALOG_WORKS: readonly Artwork[] = [...WORKS, ...CURATED_WORKS];
export const CURATED_THEMES = seed.themes as Readonly<Record<string, readonly number[]>>;
const BY_ID = new Map(CATALOG_WORKS.map(work => [work.id, work]));
export function getCatalogWork(id:number):Artwork|undefined {return BY_ID.get(id);}
export const providerOf=(work:Artwork):CatalogProvider=>work.provider??"met";
export const catalogKey=(work:Artwork)=>providerOf(work)+":"+(work.providerId??String(work.id));
export const GALLERY_CAPACITY=12;
export const SEARCH_PAGE_SIZE=12;

export function normalizeCatalogText(value:string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
const OLD_KEYWORDS:Readonly<Record<number,readonly string[]>>={
  436535:["paisaje","cielo","nubes","horizonte","campo","trigo","sky","landscape"],
  436525:["flores","ramo","jarrón","bodegón","naturaleza muerta"],
  435882:["bodegón","naturaleza muerta","manzanas","frutas","flores"],
  436529:["retrato","figura","mujer","portrait"],
};
export function searchCatalog(raw:string,provider:"all"|CatalogProvider="all"):Artwork[]{
  const q=normalizeCatalogText(raw),tokens=q.split(" ").filter(Boolean);
  if(!q && raw.trim())return [];
  return CATALOG_WORKS.filter(w=>{
    if(provider!=="all"&&providerOf(w)!==provider)return false;
    const content=normalizeCatalogText([w.title,w.artist,w.date,w.medium,w.accessionNumber,w.category,...(w.keywords??OLD_KEYWORDS[w.id]??[])].join(" "));
    return tokens.every(token=>content.includes(token));
  });
}
export function uniqueWorks(works:readonly Artwork[]):Artwork[]{
  const seen=new Set<string>();
  return works.filter(work=>{const key=catalogKey(work);if(seen.has(key))return false;seen.add(key);return true;});
}
