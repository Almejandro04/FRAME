import sharp from "sharp";
import type { Artwork } from "../data/works";
import { catalogKey, searchCatalog, uniqueWorks, type CatalogProvider } from "../data/catalog";

export type LiveProvider = Extract<CatalogProvider,"met"|"cleveland">;
export type MuseumFilter = "all"|LiveProvider;
export const PAGE_SIZE=12;
const META_BASE = "https://collectionapi.metmuseum.org/public/collection/";
const CMA_BASE = "https://openaccess-api.clevelandart.org/api/artworks";
const HOSTS=new Set(["images.metmuseum.org","images2.metmuseum.org","openaccess-cdn.clevelandart.org"]);
const TTL=60*60*1000;
type RemoteSource=Omit<Artwork,"image"|"imageWidth"|"imageHeight"> & {remoteImage:string;provider:LiveProvider;providerId:string};
type Cached={source:RemoteSource;bytes:Buffer;work:Artwork;expires:number};
const cache=new Map<string,Cached>();
const pending=new Map<string,Promise<Cached|null>>();
const qcache=new Map<string,{value:LiveResult;expires:number}>();
const queryPending=new Map<string,Promise<LiveResult>>();
const localOnly=(p:MuseumFilter)=>p==="all"?"all":p;
export const isLiveProvider=(v:string):v is LiveProvider=>v==="met"||v==="cleveland";
export const validMuseumId=(v:string)=>/^[1-9]\d{0,9}$/.test(v) && Number(v)<1_000_000_000;
const text=(s:unknown,f="Sin dato")=>typeof s==="string"&&s.trim()?s.trim():f;
const asRecord=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const validProviderNumber=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0&&v<1_000_000_000;
function validRecord(provider:LiveProvider,raw:unknown):boolean{
 const d=asRecord(raw);
 return provider==="met" ? validProviderNumber(d.objectID)&&typeof d.isPublicDomain==="boolean"&&typeof d.objectName==="string"&&typeof d.title==="string" :
  validProviderNumber(d.id)&&typeof d.share_license_status==="string"&&typeof d.type==="string"&&typeof d.title==="string";
}
export function isAllowedImage(raw:string):boolean{
 try{const u=new URL(raw);return u.protocol==="https:"&&HOSTS.has(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}
}
const safeSource=(url:unknown,hosts:readonly string[])=>{try{const u=new URL(String(url));return u.protocol==="https:"&&hosts.includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}};
export function normalizeMuseum(provider:LiveProvider,raw:unknown):RemoteSource|null{
 const d=asRecord(raw);
 if(provider==="met"){
  const id=String(d.objectID), image=text(d.primaryImageSmall,""),source=safeSource(d.objectURL,["www.metmuseum.org","metmuseum.org"]);
  if(d.isPublicDomain!==true||d.objectName!=="Painting"||!validMuseumId(id)||!text(d.title,"")||!source||!isAllowedImage(image))return null;
  return {id:Number(id),provider,providerId:id,title:text(d.title),artist:text(d.artistDisplayName,"Autor no identificado"),date:text(d.objectDate),medium:text(d.medium),dimensions:text(d.dimensions),creditLine:text(d.creditLine),accessionNumber:text(d.accessionNumber),source,museum:"The Metropolitan Museum of Art",publicDomain:true,license:"CC0",remoteImage:image};
 }
 const id=String(d.id), web=asRecord(asRecord(d.images).web), image=text(web.url,""),source=safeSource(d.url,["clevelandart.org","www.clevelandart.org"]);
 if(d.share_license_status!=="CC0"||d.type!=="Painting"||!validMuseumId(id)||!text(d.title,"")||!source||!isAllowedImage(image))return null;
 const creators=Array.isArray(d.creators)?d.creators.map(asRecord):[];
 const artist=creators.find(x=>x.role==="artist")??creators[0];
 return {id:1_000_000_000+Number(id),provider,providerId:id,title:text(d.title),artist:text(artist?.name,"Autor no identificado"),date:text(d.creation_date),medium:text(d.technique),dimensions:text(d.measurements),creditLine:text(d.creditline),accessionNumber:text(d.accession_number),source,museum:"Cleveland Museum of Art",publicDomain:true,license:"CC0",remoteImage:image};
}
const translate:Record<string,string>={"paisaje":"landscape","cielo":"sky","nubes":"clouds","flores":"flowers","jardín":"garden","jardin":"garden","bodegón":"still life","bodegon":"still life","retrato":"portrait","agua":"water","noche":"night","luna":"moonlight","campo":"field","cosecha":"harvest","mar":"sea","río":"river","rio":"river"};
export function museumQuery(q:string){return translate[q.trim().toLowerCase()]??q.trim();}
async function readBounded(r:Response,cap:number):Promise<Buffer>{
 if(Number(r.headers.get("content-length")??0)>cap||!r.body)throw new Error("Museum response too large");
 const reader=r.body.getReader();let size=0;const chunks:Buffer[]=[];
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>cap)throw new Error("Museum response too large");chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks);
}
async function json(url:string){
 const u=new URL(url);
 if(u.protocol!=="https:"||!["collectionapi.metmuseum.org","openaccess-api.clevelandart.org"].includes(u.hostname)||u.username||u.password||u.port)throw Error("Invalid museum endpoint");
 const r=await fetch(url,{signal:AbortSignal.timeout(9000),headers:{Accept:"application/json"},cache:"no-store",redirect:"error"});
 if(!r.ok||!r.headers.get("content-type")?.includes("json"))throw new Error("Museum HTTP "+r.status);
 return JSON.parse((await readBounded(r,6_000_000)).toString("utf8"));
}
async function getImage(raw:string){
 let url=raw;
 for(let step=0;step<4;step++){
  if(!isAllowedImage(url))throw new Error("Image host rejected");
  const r=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:"manual",cache:"no-store"});
  if(r.status>=300&&r.status<400&&r.headers.get("location")){url=new URL(r.headers.get("location")!,url).href;continue;}
  if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw new Error("Image HTTP "+r.status);
  return sharp(await readBounded(r,10_000_000),{limitInputPixels:45_000_000}).rotate().resize({width:800,height:800,fit:"inside",withoutEnlargement:true}).jpeg({quality:82,mozjpeg:true}).toBuffer({resolveWithObject:true});
 }
 throw new Error("Too many redirects");
}
async function sourceById(provider:LiveProvider,id:string){
 const raw=await json(provider==="met"?META_BASE+"v1/objects/"+id:CMA_BASE+"/"+id);
 const record=provider==="met"?raw:raw.data;
 if(!validRecord(provider,record)||String(provider==="met"?record.objectID:record.id)!==id)throw Error("Malformed or mismatched artwork record");
 return normalizeMuseum(provider,record);
}
async function load(provider:LiveProvider,id:string,preloaded?:RemoteSource):Promise<Cached|null>{
 if(!validMuseumId(id))return null;
 const key=provider+":"+id;
 const hit=cache.get(key);if(hit&&hit.expires>Date.now())return hit;
 const running=pending.get(key);if(running)return running;
 if(pending.size>=24)throw new Error("Image queue busy");
 const job=(async()=>{
   const source=preloaded??await sourceById(provider,id);if(!source||source.provider!==provider||source.providerId!==id)return null;
   const result=await getImage(source.remoteImage);
   if(result.info.width<150||result.info.height<150)return null;
   const work:Artwork={...source,image:"/api/artwork-image?provider="+provider+"&id="+id,imageWidth:result.info.width,imageHeight:result.info.height};
   const entry={source,work,bytes:result.data,expires:Date.now()+TTL};
   if(cache.size>=180)cache.delete(cache.keys().next().value!);cache.set(key,entry);return entry;
 })();
 pending.set(key,job);try{return await job;}finally{pending.delete(key);}
}
export async function readArtworkImage(provider:LiveProvider,id:string){return (await load(provider,id))?.bytes??null;}
type ProviderResult={works:Artwork[];hasMore:boolean;unavailable:boolean};
const validTotal=(n:unknown):number=>{if(typeof n!=="number"||!Number.isSafeInteger(n)||n<0)throw Error("Invalid result total");return n;};
async function searchProvider(provider:LiveProvider,q:string,page:number,size=6):Promise<ProviderResult>{
 const query=museumQuery(q),offset=(page-1)*size;
 const works:Artwork[]=[];let hasMore=false,unavailable=false,stopped=false,timer:ReturnType<typeof setTimeout>|undefined;
 // A slow provider must not hold the HTTP request indefinitely. In-flight image
 // fetches keep their own bounded timeout, and no new work starts after this deadline.
 const deadline=new Promise<void>(resolve=>{timer=setTimeout(()=>{stopped=true;unavailable=true;resolve();},12_000);});
 const task=(async()=>{
  try{
   let candidates:(RemoteSource|string)[]=[],total=0;
   if(provider==="met"){
    const p=new URLSearchParams({q:query,hasImages:"true",departmentId:"11",offset:String(offset),limit:String(size)});
    const d=await json(META_BASE+"v1.1/search?"+p);total=validTotal(d.total);
    if(!Array.isArray(d.objectIDs)&&!(d.objectIDs===null&&total===0))throw Error("Invalid Met results");
    const ids:unknown[]=(d.objectIDs??[]).slice(0,size);
    if(ids.some(id=>!validProviderNumber(id))||(!ids.length&&total>offset))unavailable=true;
    candidates=ids.filter(validProviderNumber).map(String);
   }else{
    const p=new URLSearchParams({q:query,cc0:"1",has_image:"1",type:"Painting",skip:String(offset),limit:String(size)});
    const d=await json(CMA_BASE+"/?"+p);total=validTotal(d.info?.total);
    if(!Array.isArray(d.data))throw Error("Invalid Cleveland results");
    const rows:unknown[]=d.data.slice(0,size);
    if(rows.some(row=>!validRecord("cleveland",row))||(!rows.length&&total>offset))unavailable=true;
    candidates=rows.filter(row=>validRecord("cleveland",row)).map(row=>normalizeMuseum("cleveland",row)).filter((v):v is RemoteSource=>v!==null);
   }
   if(stopped)return;
   hasMore=offset+size<total;
   const ordered=new Map<number,Artwork>();
   let next=0;
   await Promise.all(Array.from({length:Math.min(candidates.length,3)},async()=>{
     while(!stopped&&next<candidates.length){
       const index=next++,value=candidates[index];
       try{const data=typeof value==="string"?await load(provider,value):await load(provider,value.providerId,value);
         if(!stopped&&data)ordered.set(index,data.work);
       }catch{if(!stopped)unavailable=true;}
       if(!stopped)works.splice(0,works.length,...[...ordered].sort((a,b)=>a[0]-b[0]).map(x=>x[1]));
     }
   }));
  }catch{if(!stopped)unavailable=true;}
 })();
 try{await Promise.race([task,deadline]);return {works:[...works],hasMore,unavailable};}
 finally{stopped=true;if(timer)clearTimeout(timer);}
}
export type LiveResult={works:Artwork[];page:number;hasMore:boolean;unavailable:LiveProvider[];source:"museum"|"local"};
export async function searchMuseums(q:string,page:number,filter:MuseumFilter):Promise<LiveResult>{
 const normalized=q.trim(),key=JSON.stringify([normalized.toLowerCase(),page,filter]),hit=qcache.get(key);
 if(hit&&hit.expires>Date.now())return hit.value;
 const inFlight=queryPending.get(key);if(inFlight)return inFlight;
 // Bound concurrent remote requests; verified local catalog remains available.
 const local=()=>{const results=searchCatalog(normalized,localOnly(filter));return {works:results.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE),page,hasMore:results.length>page*PAGE_SIZE,unavailable:[] as LiveProvider[],source:"local" as const};};
 if(!normalized)return local();
 if(queryPending.size>=4)return {...local(),unavailable:filter==="all"?["met","cleveland"]:[filter]};
 const job=(async()=>{
  const sources:LiveProvider[]=filter==="all"?["met","cleveland"]:[filter];
  const result=await Promise.all(sources.map(provider=>searchProvider(provider,normalized,page,PAGE_SIZE/sources.length)));
  const unavailable=sources.filter((_,i)=>result[i].unavailable),works=uniqueWorks(result.flatMap(r=>r.works));
  const value:LiveResult=unavailable.length===sources.length&&works.length===0?{...local(),unavailable}:{works,page,hasMore:result.some(r=>r.hasMore),unavailable,source:"museum"};
  if(qcache.size>=96)qcache.delete(qcache.keys().next().value!);
  qcache.set(key,{value,expires:Date.now()+(unavailable.length?30_000:TTL)});return value;
 })();
 queryPending.set(key,job);try{return await job;}finally{queryPending.delete(key);}
}
