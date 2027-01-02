import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createHash } from "node:crypto";

const root=process.cwd(), dest=path.join(root,"public","art","catalog");
const output=path.join(root,"src","data","catalogSeed.json");
const M="https://collectionapi.metmuseum.org/public/collection/", C="https://openaccess-api.clevelandart.org/api/artworks";
const approvedHosts=new Set(["images.metmuseum.org","images2.metmuseum.org","openaccess-cdn.clevelandart.org"]);
const used=new Set(), digests=new Set(), entries=[], themes={};
const conf=[
  {key:"poolrooms",terms:["canal","water lilies","lake","river"],category:"Agua",tags:["agua","canal","water","río","rio","lago","paisaje","reflejos"],cm:[136760,169767,141166,137224],met:[437460,12460]},
  {key:"blue-garden",terms:["garden","flower garden","trees","flowers"],category:"Flores",tags:["jardín","jardin","garden","flores","flowers","naturaleza","vegetación","paisaje"],cm:[127953,130457,149414],met:[437307,436528]},
  {key:"golden-field",terms:["harvest","wheat field","haystacks","sunset","field"],category:"Paisaje",tags:["paisaje","landscape","campo","trigo","harvest","cosecha","sol","dorado"],cm:[173542,118116,108806,148215],met:[]},
  {key:"violet-field",terms:["moonlight","twilight","lavender","meadow","dusk"],category:"Sueños",tags:["sueños","suenos","dream","luna","moonlight","crepúsculo","atardecer","paisaje"],cm:[132015,155097,147906,153729],met:[]},
  {key:"prism-night",terms:["nocturne","night scene","night sky","moonlight","stars"],category:"Noche",tags:["noche","night","nocturno","estrellas","luna","luces"],cm:[136668,164630,150088],met:[]},
  {key:"cloud-room",terms:["clouds","sky","seascape","mountains","cloud study"],category:"Cielo",tags:["cielo","sky","nubes","clouds","paisaje","horizonte","aire"],cm:[115050,143776,145987,140452],met:[]}
];
const safeText=(s,f="Sin dato")=>typeof s==="string"&&s.trim()?s.trim():f;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{"Accept":"application/json","User-Agent":"FRAME portfolio catalogue (read-only public museum data)"}});
 if(!r.ok)throw Error("HTTP "+r.status);
 return r.json();
}
async function imageBytes(url){
 let current=new URL(url);
 for(let i=0;i<4;i++){
   if(current.protocol!=="https:"||!approvedHosts.has(current.hostname)||current.username||current.password)throw Error("Image host not approved");
   const r=await fetch(current,{signal:AbortSignal.timeout(15000),redirect:"manual"});
   if(r.status>=300&&r.status<400&&r.headers.get("location")){current=new URL(r.headers.get("location"),current);continue;}
   if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw Error("Image HTTP "+r.status);
   const len=Number(r.headers.get("content-length")||0); if(len>10_000_000)throw Error("Image too large");
   const reader=r.body.getReader();const chunks=[];let n=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>10_000_000)throw Error("Image too large");chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
   return Buffer.concat(chunks);
 }
 throw Error("Too many redirects");
}
async function getMeta(provider,rawId){
 if(provider==="met"){
  const d=await json(M+"v1/objects/"+rawId);
  if(d.isPublicDomain!==true||d.objectName!=="Painting"||!d.primaryImageSmall||!d.objectURL)return null;
  return {id:Number(d.objectID),provider:"met",providerId:String(d.objectID),title:safeText(d.title),artist:safeText(d.artistDisplayName,"Autor no identificado"),date:safeText(d.objectDate),medium:safeText(d.medium),dimensions:safeText(d.dimensions),creditLine:safeText(d.creditLine),accessionNumber:safeText(d.accessionNumber),source:d.objectURL,museum:"The Metropolitan Museum of Art",publicDomain:true,license:"CC0",remoteImage:d.primaryImageSmall};
 }
 const d=(await json(C+"/"+rawId)).data;
 if(!d||d.share_license_status!=="CC0"||d.type!=="Painting"||!d.images?.web?.url||!d.url)return null;
 return {id:1_000_000_000+Number(d.id),provider:"cleveland",providerId:String(d.id),title:safeText(d.title),artist:safeText(d.creators?.find(x=>x.role==="artist")?.name||d.creators?.[0]?.name,"Autor no identificado"),date:safeText(d.creation_date),medium:safeText(d.technique),dimensions:safeText(d.measurements),creditLine:safeText(d.creditline),accessionNumber:safeText(d.accession_number),source:d.url,museum:"Cleveland Museum of Art",publicDomain:true,license:"CC0",remoteImage:d.images.web.url};
}
async function accept(provider,id,theme){
 let meta;
 try{
  const key=provider+":"+id;if(used.has(key))return false;
  meta=await getMeta(provider,id);if(!meta)return false;
  if(entries.some(w=>w.provider===provider&&w.accessionNumber===meta.accessionNumber))return false;
  // Do not import irrelevant/violent subjects simply because a term occurs in their description.
  if(/(?:battle|assault|martyr|crucifix|witchcraft|abduction|massacre|bloody|nude|seduction|execution|christ|virgin|madonna|fight between)/i.test(meta.title))return false;
  const buffer=await imageBytes(meta.remoteImage);
  const reduced=await sharp(buffer,{limitInputPixels:45_000_000}).rotate().resize({width:800,height:800,fit:"inside",withoutEnlargement:true}).jpeg({quality:82,mozjpeg:true}).toBuffer({resolveWithObject:true});
  if(reduced.info.width<200||reduced.info.height<200)return false;
  const hash=createHash("sha256").update(reduced.data).digest("hex");
  if(digests.has(hash))return false;
  const file=provider+"-"+meta.providerId+".jpg";
  await fs.writeFile(path.join(dest,file),reduced.data);
  const sample=await sharp(reduced.data).resize(32,32,{fit:"fill"}).removeAlpha().raw().toBuffer();
  const bins=new Map();
  for(let i=0;i<sample.length;i+=3){const rgb=[sample[i],sample[i+1],sample[i+2]];if(Math.max(...rgb)-Math.min(...rgb)<22||Math.max(...rgb)<55||Math.min(...rgb)>223)continue;const b=rgb.map(v=>Math.min(255,Math.floor(v/32)*32+16));const hex="#"+b.map(x=>x.toString(16).padStart(2,"0")).join("");bins.set(hex,(bins.get(hex)||0)+1);}
  meta={...meta,image:"/art/catalog/"+file,imageWidth:reduced.info.width,imageHeight:reduced.info.height,category:theme.category,keywords:theme.tags,dominantColor:[...bins].sort((a,b)=>b[1]-a[1])[0]?.[0]||"#a0a0a0",sha256:hash};
  used.add(key);digests.add(hash);entries.push(meta);themes[theme.key].push(meta.id);
  console.log(theme.key,provider,id,meta.title,Math.round(reduced.data.length/1024)+" KB");
  return true;
 }catch(e){console.warn("SKIP",provider,id,meta?.title||"",e.message);return false;}
}
async function candidates(provider,term){
 if(provider==="met"){
  const params=new URLSearchParams({q:term,hasImages:"true",departmentId:"11",limit:"24"});
  return (await json(M+"v1.1/search?"+params)).objectIDs||[];
 }
 const params=new URLSearchParams({q:term,cc0:"1",has_image:"1",type:"Painting",limit:"18"});
 return ((await json(C+"/?"+params)).data||[]).map(x=>x.id);
}
await fs.mkdir(dest,{recursive:true});
const selection=JSON.parse(await fs.readFile(path.join(root,"scripts","catalog-selection.json"),"utf8"));
const previous = process.argv.includes("--refresh") ? [] : await fs.readFile(output,"utf8").then(x=>JSON.parse(x).works).catch(()=>[]);
const existing=new Map(previous.map(w=>[w.provider+":"+w.providerId,w]));
for(const theme of conf){
 themes[theme.key]=[];
 for(const record of selection[theme.key]){
   const key=record.provider+":"+record.id,old=existing.get(key);
   let reused=false;
   if(old){
     const file=path.join(root,"public",old.image.replace(/^\//,""));
     const bytes=await fs.readFile(file).catch(()=>null);
     if(bytes&&createHash("sha256").update(bytes).digest("hex")===old.sha256&&!used.has(key)&&!digests.has(old.sha256)){
       used.add(key);digests.add(old.sha256);entries.push({...old,category:theme.category,keywords:theme.tags});
       themes[theme.key].push(old.id);reused=true;
     }
   }
   if(!reused && !await accept(record.provider,record.id,theme))throw Error("Curated artwork failed: "+key);
 }
 if(themes[theme.key].length!==selection[theme.key].length)throw Error("Incomplete theme "+theme.key);
}
await fs.writeFile(output,JSON.stringify({generatedAt:new Date().toISOString().slice(0,10),themes,works:entries},null,2)+"\n");
console.log("TOTAL",entries.length,Object.fromEntries(Object.entries(themes).map(([k,v])=>[k,v.length])));
