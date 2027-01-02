// Offline tests against the modules imported by HubShell and HubCameraRig.
const fs=require("node:fs"),ts=require("typescript"),assert=require("node:assert/strict");
const THREE=require("three");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const S=require("../src/data/hubSpace.ts"),T=require("../src/data/hubThemes.ts"),C=require("../src/data/hubCamera.ts"),H=require("../src/data/hubState.ts"),{WORKS}=require("../src/data/works.ts");
const Catalog=require("../src/data/catalog.ts");
let cases=0;
for(let seed=0;seed<128;seed++){const doors=T.buildHubDoors(seed,"cielo");assert.equal(doors.length,4);assert.deepEqual(doors.map(d=>d.slot),[0,1,2,3]);assert.notEqual(doors[1].theme.id,doors[2].theme.id);assert.equal(doors[1].theme.workIds.filter(id=>doors[2].theme.workIds.includes(id)).length,0);assert.deepEqual(T.buildHubDoors(seed,"cielo"),doors);cases++;}
for(const [q,n] of [["cielo",2],["Van Gogh",3],["retrato",1]]){assert.ok(T.searchWorks(q).works.length>=n,q);cases++;}
for(const [q,n] of [["no-coincidencia-123",0],["!!!",0],["",Catalog.CATALOG_WORKS.length]]){assert.equal(T.searchWorks(q).works.length,n,q);cases++;}
assert.notEqual(T.buildHubDoors(7,"flores")[3].theme.motif,T.buildHubDoors(7,"bodegón")[3].theme.motif);
assert.notDeepEqual(T.buildHubDoors(7,"cielo")[3].theme.palette,T.buildHubDoors(7,"paisaje")[3].theme.palette);
assert.equal(H.recoverPhaseAfterContextLoss("entering"),"corridor");assert.equal(H.recoverPhaseAfterContextLoss("leaving"),"room");
for(const p of ["room","intro","corridor"])assert.equal(H.recoverPhaseAfterContextLoss(p),p);
cases+=7;
assert.equal(H.beginIntro("intro",false,true),"rising");
assert.equal(H.beginIntro("intro",true,true),"room");
assert.equal(H.beginIntro("intro",false,false),"room");
assert.equal(H.beginIntro("rising",false,true),"rising");
assert.equal(H.beginIntro("room",false,true),"room");
assert.equal(H.completeRise("intro"),"intro"); // No auto-completion while waiting.
assert.equal(H.completeRise("rising"),"room");
assert.equal(H.recoverPhaseAfterContextLoss("intro"),"intro");
assert.equal(H.recoverPhaseAfterContextLoss("rising"),"room");
cases+=9;
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[768,1024],[390,844],[360,800],[320,640]]){
const viewport={width,height},fov=C.getRoomFov(viewport),intro=C.getIntroPose(0,fov);
assert.ok(intro.target[1]-intro.position[1]>8);assert.deepEqual(C.getIntroPose(1,fov),C.getRoomPose(0,fov));
for(let d=0;d<4;d++){const pose=C.getRoomPose(d,fov),cam=new THREE.PerspectiveCamera(fov,width/height,.08,110);cam.position.set(...pose.position);cam.lookAt(...pose.target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
for(const [x,y] of [[-2.2,1.65],[2.2,1.65],[0,S.HUB_SPACE.portal.apexY]]){const p=new THREE.Vector3(...S.corridorPoint(d,S.HUB_SPACE.half,x,y)).project(cam);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1,`Portal ${width}x${height} direction ${d}`);}
assert.equal(S.normalizeHeading(d+4),d);
const start=C.getTravelPose(d,WORKS,viewport,0,"enter"),end=C.getTravelPose(d,WORKS,viewport,1,"enter"),reverse=C.getTravelPose(d,WORKS,viewport,0,"return"),arrived=C.getTravelPose(d,WORKS,viewport,1,"return");
assert.ok(start.position.every((a,i)=>near(a,pose.position[i])));assert.ok(end.position.every((a,i)=>near(a,reverse.position[i])));assert.ok(arrived.position.every((a,i)=>near(a,pose.position[i])));cases++;}
}
for(let n=1;n<=4;n++){const layout=T.layoutEndWall(WORKS.slice(0,n));for(const p of layout.placements)assert.ok(near(p.width/p.height,p.work.imageWidth/p.work.imageHeight));
for(let i=0;i<layout.placements.length;i++)for(let j=i+1;j<layout.placements.length;j++){const a=layout.placements[i],b=layout.placements[j],border=T.END_WALL.frameBorder;assert.ok(Math.abs(a.x-b.x)+1e-6>=(a.width+b.width)/2+2*border||Math.abs(a.y-b.y)+1e-6>=(a.height+b.height)/2+2*border);}
cases++;
}
for(const gl of [true,false])for(const prefer of [true,false]){assert.equal(H.resolveRenderMode(gl,prefer),gl&&!prefer?"3d":"static");cases++;}
for(let i=0;i<4;i++)for(let j=0;j<4;j++){const a=S.HEADINGS[i].direction,b=S.HEADINGS[j].direction;assert.equal(a.reduce((sum,v,k)=>sum+v*b[k],0),i===j?1:Math.abs(i-j)===2?-1:0);cases++;}
// Individual artwork stations: spatial layout, bounds, full-frame projection and empty catalog.
const B=require("../src/data/hubBays.ts");
const bays=B.layoutBays(WORKS);
assert.equal(bays.length,4); assert.deepEqual(bays.map(b=>b.side),[-1,1,-1,1]);
assert.equal(new Set(bays.map(b=>b.distance)).size,4);
assert.equal(B.layoutBays([]).length,0);assert.equal(B.clampStation(99,4),4);assert.equal(B.clampStation(-1,4),0);assert.equal(B.clampStation(2,0),0);
assert.equal(B.tailDistances().length,B.BAY_PLAN.tailRibs); assert.ok(B.tailDistances().at(-1)<S.HUB_SPACE.corridor.end);
for(const b of bays){assert.ok(near(b.width/b.height,b.work.imageWidth/b.work.imageHeight));assert.ok(b.y-b.height/2-B.BAY_PLAN.frameBorder>S.HUB_SPACE.corridor.dadoHeight);cases++;}
cases+=9;
for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[768,1024],[390,844],[360,800],[320,568],[844,390]]){
 const viewport={width,height}, compact=C.isCompactViewport(viewport);
 for(let d=0;d<4;d++) for(const b of bays){
   const pose=C.getCorridorPose(d,WORKS,viewport,undefined,b.station),cam=new THREE.PerspectiveCamera(pose.fov,width/height,.08,110);
   cam.position.set(...pose.position);cam.lookAt(...pose.target);cam.filmOffset=pose.filmOffset;cam.updateProjectionMatrix();cam.updateMatrixWorld();
   assert.ok(S.isInsideCorridor(d,pose.position[0],pose.position[2]));
   const border=B.BAY_PLAN.frameBorder;
   for(const z of [-1,1]) for(const y of [-1,1]){
     const p=new THREE.Vector3(...S.corridorPoint(d,b.distance+z*(b.width/2+border),b.side*(B.BAY_PLAN.wallPlane-.12),b.y+y*(b.height/2+border))).project(cam);
     const sx=(p.x+1)/2,sy=(1-p.y)/2;
     const ceiling=compact?(height<450?.39:.46):.97;
     const right=compact?.99:1-Math.min(392,Math.max(300,width*.31))/width;
     assert.ok(sx>=.005&&sx<=right&&sy>=.005&&sy<=ceiling,`Frame ${d}/${b.station} ${width}x${height}: ${sx},${sy}`);
   }cases++;
 }
}
// Entrance stops at the exterior edge, and the walking/turning envelopes overlap smoothly.
assert.deepEqual(C.getStationMotion(0),{depart:0,walk:0,arrive:0});
assert.deepEqual(C.getStationMotion(1),{depart:1,walk:1,arrive:1});
assert.ok(C.getStationMotion(.20).depart>0&&C.getStationMotion(.20).walk>0);
assert.ok(C.getStationMotion(.76).walk<1&&C.getStationMotion(.76).arrive>0);
assert.ok(C.stationTravelDuration(0)>=1.9&&C.stationTravelDuration(60)<=4.1);
cases+=5;
for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
 for(let d=0;d<4;d++){
  const dir=S.headingDirection(d),along=p=>p.reduce((v,x,i)=>v+x*dir[i],0);
  const doorway=C.getCorridorPose(d,WORKS,viewport);
  assert.ok(along(doorway.position)>=S.HUB_SPACE.corridor.start&&along(doorway.position)<S.HUB_SPACE.corridor.start+.5);
  assert.deepEqual(C.getTravelPose(d,WORKS,viewport,1),doorway);
  let prev=-1;
  for(let i=0;i<=100;i++){const p=C.getTravelPose(d,WORKS,viewport,i/100);const next=along(p.position);assert.ok(next>=prev-1e-9);prev=next;}
  cases++;
  for(let from=0;from<=4;from++)for(let to=0;to<=4;to++)if(from!==to){
    const a=C.getCorridorPose(d,WORKS,viewport,undefined,from),b=C.getCorridorPose(d,WORKS,viewport,undefined,to);
    const axisA=C.getAxialPose(d,along(a.position),viewport),axisB=C.getAxialPose(d,along(b.position),viewport);
    let lastAlong=along(a.position);
    for(let i=0;i<=100;i++){
      const {depart,walk,arrive}=C.getStationMotion(i/100);
      const p=axisA.position.map((x,k)=>x+(axisB.position[k]-x)*walk+(a.position[k]-x)*(1-depart)+(b.position[k]-axisB.position[k])*arrive);
      assert.ok(S.isInsideCorridor(d,p[0],p[2]));assert.ok(p[1]>.5&&p[1]<S.HUB_SPACE.corridor.height-1);
      const step=along(p);assert.ok((step-lastAlong)*(along(b.position)-along(a.position))>=-1e-8);lastAlong=step;
      if(i===0||i===100)assert.ok(p.every((x,k)=>near(x,(i===0?a:b).position[k])));
    }cases++;
  }
 }
}
// Keyboard shortcuts work from the focused corridor title but never hijack actual controls.
for(const [interactive,inside,title,expected] of [[false,false,false,true],[false,true,false,false],[false,true,true,true],[true,true,true,false],[true,false,false,false]]){
 assert.equal(H.allowsStationShortcut(interactive,inside,title),expected);cases++;
}
// All fallback overview frames are confined to the side bays, including borders.
const staticRects=Array.from({length:4},(_,i)=>B.staticBayRect(i));
for(let i=0;i<staticRects.length;i++){
 const a=staticRects[i];assert.ok(i%2===0?a.x+a.width+5<410:a.x-5>790);cases++;
 for(let j=i+1;j<staticRects.length;j++){const b=staticRects[j];assert.ok(a.x+a.width+10<b.x||b.x+b.width+10<a.x);cases++;}
}
// Daily discovery and collection-derived palette: stable today, a different pairing tomorrow.
const P=require("../src/data/personalPalette.ts");
for(let day=0;day<120;day++){
 const a=new Date(2026,11,30+day,0,1),b=new Date(2026,11,30+day,23,59),next=new Date(2026,11,31+day,12);
 assert.equal(T.dailyDiscoverySeed(a),T.dailyDiscoverySeed(b));
 const today=T.selectDiscoveryPair(T.dailyDiscoverySeed(a)),tomorrow=T.selectDiscoveryPair(T.dailyDiscoverySeed(next));
 assert.notEqual(today.matching,tomorrow.matching);
 assert.notEqual(today.east.id,today.south.id);
 assert.equal(today.east.workIds.filter(id=>today.south.workIds.includes(id)).length,0);cases++;
}
const ids=WORKS.map(w=>w.id);
const empty=P.derivePersonalPalette([],"one");assert.equal(empty.wall,"#ffffff");assert.equal(empty.ceiling,"#ffffff");
assert.deepEqual(P.derivePersonalPalette(ids,"one"),P.derivePersonalPalette(ids,"one"));
assert.notDeepEqual(P.derivePersonalPalette([436529],"one"),P.derivePersonalPalette([435882],"one"));
assert.notDeepEqual(T.buildPersonalTheme("one",ids).id,T.buildPersonalTheme("two",ids).id);
assert.notDeepEqual(T.buildPersonalTheme("one",ids).id,T.buildPersonalTheme("one",[...ids].reverse()).id);
assert.deepEqual(T.buildPersonalTheme("one",[ids[0],ids[0],999999]).workIds,[ids[0]]);
cases+=7;
console.log(`FRAME hub: ${cases} offline cases passed; seven room and eight station viewport sizes; four directions.`);

// Visual-only displays cannot increase the count or alter the real station poses.
for(let n=0;n<=B.BAY_PLAN.maxWorks;n++){
 const works=Catalog.CATALOG_WORKS.slice(0,n), real=B.layoutBays(works), distant=B.layoutDistantDisplays(works);
 assert.equal(distant.length,n ? B.BAY_PLAN.tailDisplays : 0);
 assert.equal(real.length,n);
 for(const [i,p] of distant.entries()){
   assert.equal(p.work, works[i % n]);
   assert.equal(p.side,(n+i)%2===0?-1:1);
   assert.ok(near(p.distance,real.at(-1).distance+(i+1)*B.BAY_PLAN.pitch));
   assert.equal(p.station,0);
   assert.ok(p.distance>real.at(-1).distance&&p.distance<S.HUB_SPACE.corridor.end);
   assert.ok(near(p.width/p.height,p.work.imageWidth/p.work.imageHeight));
   assert.ok(works.includes(p.work));
 }
 assert.equal(B.clampStation(999,n),n);
}
console.log("Scenic repeats maintain the bay rhythm without extending navigation (13 sizes).");

const atmospheres=new Set(T.DISCOVERY_THEMES.map(t=>t.atmosphere));
assert.equal(atmospheres.size,6);
for(const theme of T.DISCOVERY_THEMES){
 const seed=T.demoSeedForTheme(theme.id);
 assert.ok(Number.isInteger(seed));
 assert.equal(T.selectDiscoveryPair(seed).east.id,theme.id);
 assert.equal(T.buildHubDoors(seed)[1].theme.id,theme.id);
 assert.equal(T.selectDiscoveryPair(seed).east.workIds.filter(id=>T.selectDiscoveryPair(seed).south.workIds.includes(id)).length,0);
}
assert.equal(T.demoSeedForTheme("unknown"),null);
console.log("6 demo selectors verified, plus invalid ID.");

// Every curated corridor has ten unique, navigable stations with an unobstructed perspective.
for(const theme of T.DISCOVERY_THEMES){
 const works=T.getThemeWorks(theme),layout=B.layoutBays(works);
 assert.equal(works.length,10);assert.equal(new Set(works.map(Catalog.catalogKey)).size,10);
 assert.equal(layout.length,10);assert.equal(B.clampStation(99,works.length),10);
 assert.ok(layout.at(-1).distance<S.HUB_SPACE.corridor.end-20);
 assert.equal(B.layoutDistantDisplays(works).length,B.BAY_PLAN.tailDisplays);
 for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
  for(const d of [0,1,2,3])for(const bay of layout){
    const pose=C.getCorridorPose(d,works,viewport,undefined,bay.station);
    assert.ok(S.isInsideCorridor(d,pose.position[0],pose.position[2]));
    assert.ok(pose.position.every(Number.isFinite));
    const cam=new THREE.PerspectiveCamera(pose.fov,viewport.width/viewport.height,.08,180);cam.position.set(...pose.position);cam.lookAt(...pose.target);cam.filmOffset=pose.filmOffset;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const compact=C.isCompactViewport(viewport),right=compact?.99:1-Math.min(392,Math.max(300,viewport.width*.31))/viewport.width;
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const border=B.BAY_PLAN.frameBorder;
      const point=new THREE.Vector3(...S.corridorPoint(d,bay.distance+dx*(bay.width/2+border),bay.side*(B.BAY_PLAN.wallPlane-.12),bay.y+dy*(bay.height/2+border))).project(cam);
      const x=(point.x+1)/2,y=(1-point.y)/2;
      assert.ok(x>=.005&&x<=right&&y>=.005&&y<=(compact?.46:.97),`Catalog frame out of view: ${theme.id}/${bay.station}`);
    }
  }
 }
}
console.log("480 expanded station projections verified for the six curated corridors.");

// The plaque uses the camera's actual projected lower frame edge, on both walls and all themes.
let labels=0;
for (const theme of T.DISCOVERY_THEMES) {
  const works=T.getThemeWorks(theme);
  for (const viewport of [{width:1920,height:842},{width:1366,height:768},{width:1024,height:768},{width:1024,height:520},{width:390,height:844}]) {
    for (const heading of [0,1,2,3]) for (const bay of B.layoutBays(works)) {
      const pose=C.getCorridorPose(heading,works,viewport,undefined,bay.station);
      const camera=new THREE.PerspectiveCamera(pose.fov,viewport.width/viewport.height,.08,180);
      camera.position.set(...pose.position);camera.lookAt(...pose.target);camera.filmOffset=pose.filmOffset;camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const lower=new THREE.Vector3(...S.corridorPoint(heading,bay.distance,bay.side*(B.BAY_PLAN.wallPlane-.12),bay.y-bay.height/2-B.BAY_PLAN.frameBorder)).project(camera);
      const anchor=C.getStationLabelAnchor(works,viewport,bay.station);
      assert.ok(near(anchor.x,(lower.x+1)*viewport.width/2,1e-4));
      assert.ok(near(anchor.y,(1-lower.y)*viewport.height/2,1e-4));
      if (!C.isCompactViewport(viewport)) assert.ok(anchor.y < viewport.height*.72);
      labels++;
    }
  }
}
assert.equal(C.getStationLabelAnchor([], {width:1366,height:768},1),null);
console.log(`${labels} plaque anchor projections verified.`);