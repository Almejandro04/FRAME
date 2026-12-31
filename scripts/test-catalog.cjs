const fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),assert=require("node:assert/strict"),crypto=require("node:crypto"),sharp=require("sharp");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const C=require("../src/data/catalog.ts"),M=require("../src/lib/museumCatalog.ts"),seed=require("../src/data/catalogSeed.json"),rights=require("../docs/catalog-rights.json");
(async()=>{
 assert.equal(C.CATALOG_WORKS.length,64);assert.equal(seed.works.length,60);
 assert.equal(new Set(C.CATALOG_WORKS.map(w=>w.id)).size,64);
 assert.equal(new Set(C.CATALOG_WORKS.map(C.catalogKey)).size,64);
 assert.equal(new Set(seed.works.map(w=>w.sha256)).size,60);
 assert.equal(new Set(Object.values(seed.themes).flat()).size,60);
 assert.equal(Object.keys(seed.themes).length,6);
 for(const ids of Object.values(seed.themes)){assert.equal(ids.length,10);assert.ok(ids.every(id=>seed.works.some(w=>w.id===id)));}
 for(const work of seed.works){
  assert.equal(work.publicDomain,true);assert.equal(work.license,"CC0");
  assert.ok(M.isAllowedImage(work.remoteImage));
  const file=path.join(__dirname,"..","public",work.image);
  const bytes=fs.readFileSync(file),meta=await sharp(bytes).metadata();
  assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),work.sha256);
  assert.equal(meta.format,"jpeg");assert.equal(meta.width,work.imageWidth);assert.equal(meta.height,work.imageHeight);
  assert.ok(meta.width<=800&&meta.height<=800&&meta.width>=200&&meta.height>=200);
  assert.ok(work.title&&work.artist&&work.source&&work.creditLine);
  const evidence=rights.sources.find(x=>x.provider===work.provider&&x.providerId===work.providerId);
  assert.ok(evidence);assert.equal(evidence.sha256,work.sha256);assert.equal(evidence.imageUrl,work.remoteImage);
  assert.equal(evidence.rightsValue,work.provider==="met"?true:"CC0");
 }
 assert.equal(C.searchCatalog("no-coincidencia-123").length,0);
 assert.ok(C.searchCatalog("cielo").length>=10);assert.ok(C.searchCatalog("flores").length>=10);
 assert.ok(C.searchCatalog("monet").length>=2);assert.ok(C.searchCatalog("","cleveland").every(w=>C.providerOf(w)==="cleveland"));
 assert.equal(C.uniqueWorks([seed.works[0],seed.works[0]]).length,1);
 for(const invalid of ["http://images.metmuseum.org/a.jpg","https://images.metmuseum.org.evil.test/a.jpg","https://p@images.metmuseum.org/a.jpg","https://127.0.0.1/a.jpg","https://images.metmuseum.org:8000/a.jpg","file:///x.jpg"])assert.equal(M.isAllowedImage(invalid),false);
 for(const id of ["","0","-1","a","1/2","1e3","1000000000"])assert.equal(M.validMuseumId(id),false);
 assert.equal(M.museumQuery("cielo"),"sky");assert.equal(M.museumQuery("Van Gogh"),"Van Gogh");
 const met={objectID:123,objectName:"Painting",isPublicDomain:true,primaryImageSmall:"https://images.metmuseum.org/a.jpg",objectURL:"https://www.metmuseum.org/art/collection/search/123",title:"Test"};
 assert.equal(M.normalizeMuseum("met",met).providerId,"123");
 for(const change of [{isPublicDomain:false},{objectName:"Drawing"},{primaryImageSmall:"https://evil.test/a"},{objectURL:"http://www.metmuseum.org/x"},{title:""},{objectID:"a"}])assert.equal(M.normalizeMuseum("met",{...met,...change}),null);
 const cma={id:123,type:"Painting",share_license_status:"CC0",images:{web:{url:"https://openaccess-cdn.clevelandart.org/a.jpg"}},url:"https://clevelandart.org/art/x",title:"Test"};
 assert.equal(M.normalizeMuseum("cleveland",cma).id,1000000123);
 for(const change of [{share_license_status:"Other"},{type:"Sculpture"},{images:{}},{url:"https://evil.test/x"},{id:"x"}])assert.equal(M.normalizeMuseum("cleveland",{...cma,...change}),null);
 const page1=await M.searchMuseums("",1,"all"),page2=await M.searchMuseums("",2,"all");
 assert.equal(page1.works.length,12);assert.equal(page2.works.length,12);assert.ok(page1.hasMore);assert.equal(page1.works.filter(w=>page2.works.some(x=>x.id===w.id)).length,0);
 // No network required: simulate outage of both providers and partial failure.
 const originalFetch=global.fetch;
 try{
   global.fetch=async()=>{throw new Error("simulated offline");};
   const fallback=await M.searchMuseums("jardín",1,"all");
   assert.equal(fallback.source,"local");assert.equal(fallback.unavailable.length,2);assert.ok(fallback.works.length>0);
   const jpeg=await sharp({create:{width:300,height:200,channels:3,background:"#9b8c71"}}).jpeg().toBuffer();
   global.fetch=async(url)=>{
      const s=String(url);
      if(s.startsWith("https://collectionapi.metmuseum.org"))throw new Error("simulated Met outage");
      if(s.startsWith("https://openaccess-api.clevelandart.org"))return Response.json({data:[{...cma,id:999999,title:"Fixture"}],info:{total:1}});
      if(s==="https://openaccess-cdn.clevelandart.org/a.jpg")return new Response(jpeg,{headers:{"Content-Type":"image/jpeg"}});
      throw new Error("unexpected request "+s);
   };
   const partial=await M.searchMuseums("fixture-test",1,"all");
   assert.equal(partial.source,"museum");assert.deepEqual(partial.unavailable,["met"]);
   assert.equal(partial.works.length,1);assert.equal(partial.works[0].imageWidth,300);
   assert.ok(await M.readArtworkImage("cleveland","999999"));
   global.fetch=async()=>Response.json({bad:"schema"});
   const malformed=await M.searchMuseums("malformed-response",1,"all");
   assert.equal(malformed.source,"local");assert.equal(malformed.unavailable.length,2);
   global.fetch=async(url)=>String(url).includes("collectionapi.metmuseum.org")?Response.json({total:1,objectIDs:[null]}):Response.json({info:{total:1},data:[null]});
   const malformedRows=await M.searchMuseums("flores",1,"all");
   assert.equal(malformedRows.source,"local");assert.equal(malformedRows.unavailable.length,2);assert.ok(malformedRows.works.length>=10);
   let images=0;
   global.fetch=async(url)=>{
     const s=String(url);
     if(s.startsWith("https://openaccess-api.clevelandart.org"))return Response.json({data:Array.from({length:100},(_,i)=>({...cma,id:900000+i,title:"Bounded "+i})),info:{total:100}});
     if(s==="https://openaccess-cdn.clevelandart.org/a.jpg"){images++;return new Response(jpeg,{headers:{"Content-Type":"image/jpeg"}});}
     throw Error("unexpected");
   };
   const bounded=await M.searchMuseums("bound-test",1,"cleveland");
   assert.equal(bounded.works.length,12);assert.equal(images,12);assert.ok(bounded.hasMore);
   const second=await M.searchMuseums("bound-test",1,"cleveland");assert.deepEqual(second,bounded);assert.equal(images,12);
 }finally{global.fetch=originalFetch;}
 console.log("Catalog: 60 image hashes/dimensions, license and source validation, search/pagination, complete and partial provider outage passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
