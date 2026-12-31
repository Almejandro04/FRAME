import fs from "node:fs/promises";
const seed=JSON.parse(await fs.readFile("src/data/catalogSeed.json","utf8"));
const records=[];let next=0;
await Promise.all(Array.from({length:3},async()=>{while(next<seed.works.length){
 const work=seed.works[next++];const url=work.provider==="met"?"https://collectionapi.metmuseum.org/public/collection/v1/objects/"+work.providerId:"https://openaccess-api.clevelandart.org/api/artworks/"+work.providerId;
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok)throw Error("HTTP "+r.status+" for "+work.providerId);
 const json=await r.json(),d=work.provider==="met"?json:json.data;
 const field=work.provider==="met"?"isPublicDomain":"share_license_status",value=d[field];
 if((work.provider==="met"&&value!==true)||(work.provider==="cleveland"&&value!=="CC0"))throw Error("Rights revoked "+work.providerId);
 const id=String(work.provider==="met"?d.objectID:d.id),image=work.provider==="met"?d.primaryImageSmall:d.images?.web?.url;
 if(id!==work.providerId||image!==work.remoteImage||d.title.trim()!==work.title)throw Error("Metadata drift "+work.providerId);
 records.push({provider:work.provider,providerId:id,metadataUrl:url,title:d.title,rightsField:field,rightsValue:value,imageUrl:image,accessionNumber:work.accessionNumber,sha256:work.sha256});
}}));
records.sort((a,b)=>a.provider.localeCompare(b.provider)||Number(a.providerId)-Number(b.providerId));
await fs.writeFile("docs/catalog-rights.json",JSON.stringify({verifiedAt:new Date().toISOString(),sources:records},null,2)+"\n");
console.log("Verified online:",records.length,"rights, identifiers, title and image URLs against museum APIs.");
