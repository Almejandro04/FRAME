"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { HUB_SPACE } from "@/data/hubSpace";
import { BAY_PLAN, tailDistances } from "@/data/hubBays";
import type { HubTheme } from "@/data/hubThemes";
import type { HubCorridorMaterials } from "./hubMaterials";

const S=HUB_SPACE.corridor;
const CENTER=S.start+S.length/2;
const HALF=S.halfWidth, H=S.height;
const RIBS=[...S.ribOffsets.map(offset=>S.start+offset),...tailDistances()];

function texture(draw:(ctx:CanvasRenderingContext2D,size:number)=>void, repeat:[number,number]=[1,1]) {
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear la textura dreamcore");
  draw(ctx,256);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(...repeat);map.anisotropy=4;return map;
}
/** Procedural satin ceramic with four tiles across; repetition set by world dimensions. */
export function ceramicTexture(base:string, grout:string, repeat:[number,number]) {
  return texture((ctx,size)=>{
    ctx.fillStyle=grout;ctx.fillRect(0,0,size,size);
    const w=size/4;
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){
      const gradient=ctx.createLinearGradient(x*w,y*w,(x+1)*w,(y+1)*w);
      gradient.addColorStop(0,"#ffffff");gradient.addColorStop(.15,base);gradient.addColorStop(1,base);
      ctx.fillStyle=gradient;ctx.fillRect(x*w+1.7,y*w+1.7,w-3.4,w-3.4);
      ctx.strokeStyle="rgba(255,255,255,.20)";ctx.strokeRect(x*w+3,y*w+3,w-6,w-6);
    }
  },repeat);
}
/** Baked caustic lines rather than reflection probes or render targets. */
function waterTexture() {
  return texture((ctx,n)=>{
    const g=ctx.createLinearGradient(0,0,n,n);g.addColorStop(0,"#79d2d6");g.addColorStop(.5,"#459da9");g.addColorStop(1,"#73c8d0");ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    for(let i=-3;i<20;i++){
      ctx.beginPath();ctx.strokeStyle=i%3===0?"rgba(230,255,252,.45)":"rgba(180,244,240,.20)";ctx.lineWidth=i%3===0?2:1;
      for(let x=-5;x<=n+5;x+=4){const y=i*16+6*Math.sin(x*.046+i*.65)+3*Math.sin(x*.09+i*2);x===-5?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();
    }
    for(let i=-3;i<18;i++){
      ctx.beginPath();ctx.strokeStyle="rgba(220,255,247,.20)";ctx.lineWidth=1.4;
      for(let y=-5;y<=n+5;y+=4){const x=i*17+8*Math.sin(y*.043+i*1.2);y===-5?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();
    }
  },[1,65]);
}
function windowTexture() {
  return texture((ctx,n)=>{
    const g=ctx.createLinearGradient(0,0,0,n);g.addColorStop(0,"#5b9dcd");g.addColorStop(.48,"#b9f3ff");g.addColorStop(1,"#73d7d5");ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    const glow=ctx.createRadialGradient(n*.36,n*.4,4,n*.36,n*.4,n*.6);glow.addColorStop(0,"rgba(242,255,255,.74)");glow.addColorStop(1,"rgba(242,255,255,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,n,n);
    for(const [x,y,r] of [[60,170,65],[210,185,80],[130,218,80]]){const c=ctx.createRadialGradient(x,y,1,x,y,r);c.addColorStop(0,"rgba(255,255,255,.44)");c.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=c;ctx.fillRect(0,0,n,n);}
  });
}
function Poolroom({materials}:{materials:HubCorridorMaterials}) {
  const assets=useMemo(()=>{
    const map=ceramicTexture("#d5bbd0","#a38b9d",[7,131]);const waterMap=waterTexture();
    const vault=new THREE.MeshStandardMaterial({map,roughness:.36,metalness:.02,side:THREE.BackSide});
    const water=new THREE.MeshStandardMaterial({map:waterMap,roughness:.12,metalness:.12,emissive:"#187c87",emissiveIntensity:.28});
    const rim=new THREE.MeshStandardMaterial({color:"#b3d5d6",roughness:.28,metalness:.03});
    return {map,waterMap,vault,water,rim};
  },[]);
  useEffect(()=>()=>{assets.map.dispose();assets.waterMap.dispose();assets.vault.dispose();assets.water.dispose();assets.rim.dispose();},[assets]);
  return <group>
    {/* A real semicylindrical tile vault. The flat original ceiling remains above it. */}
    <mesh position={[0,H-HALF-.035,-CENTER]} rotation={[Math.PI/2,0,0]} material={assets.vault}>
      <cylinderGeometry args={[HALF-.02,HALF-.02,S.length,42,1,true,Math.PI/2,Math.PI]}/>
    </mesh>
    {/* Narrow basins are outside the center and end before the walking stations. */}
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*1.56,.011,-CENTER]} rotation={[-Math.PI/2,0,0]} material={assets.water}>
        <planeGeometry args={[1.12,S.length-1.4]}/>
      </mesh>
      <mesh position={[side*.99,.028,-CENTER]} material={assets.rim}><boxGeometry args={[.055,.055,S.length-1.4]}/></mesh>
      {/* Dry observation islands at every artwork station. */}
      {Array.from({length:BAY_PLAN.maxWorks},(_,i)=><mesh key={i} position={[side*1.56,.035,-(BAY_PLAN.firstCenter+i*BAY_PLAN.pitch)]} material={assets.rim}><boxGeometry args={[1.12,.07,1.35]}/></mesh>)}
    </group>)}
  </group>;
}

function Garden({theme,materials}:{theme:HubTheme;materials:HubCorridorMaterials}) {
  const grassRef=useRef<THREE.InstancedMesh>(null),flowerRef=useRef<THREE.InstancedMesh>(null);
  const windowFrames=useRef<THREE.InstancedMesh>(null), windowPanels=useRef<THREE.InstancedMesh>(null), verticalBars=useRef<THREE.InstancedMesh>(null), horizontalBars=useRef<THREE.InstancedMesh>(null), ceilingBeams=useRef<THREE.InstancedMesh>(null);
  const invalidate=useThree(s=>s.invalidate);
  const assets=useMemo(()=>{
    const map=windowTexture();
    const windowMat=new THREE.MeshBasicMaterial({map,toneMapped:false});
    const frame=new THREE.MeshStandardMaterial({color:"#487c94",roughness:.5,metalness:.06});
    const grassMat=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.9,side:THREE.DoubleSide});
    const flowerMat=new THREE.MeshBasicMaterial({color:"#dbf9ed"});
    const soil=new THREE.MeshStandardMaterial({color:"#285b53",roughness:1});
    const blade=new THREE.BufferGeometry();blade.setAttribute("position",new THREE.Float32BufferAttribute([-.035,0,0,.035,0,0,-.018,.18,.018,.018,.18,.018,.0,.33,.08],3));blade.setIndex([0,1,2,1,3,2,2,3,4]);blade.computeVertexNormals();
    return {map,windowMat,frame,grassMat,flowerMat,soil,blade};
  },[]);
  useEffect(()=>()=>{assets.map.dispose();for(const v of [assets.windowMat,assets.frame,assets.grassMat,assets.flowerMat,assets.soil])v.dispose();assets.blade.dispose();},[assets]);
  const count=5200, blooms=580;
  useEffect(()=>{
    const grass=grassRef.current, flowers=flowerRef.current;if(!grass||!flowers)return;
    let seed=1441;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const dummy=new THREE.Object3D(), color=new THREE.Color();
    for(let i=0;i<count;i++){
      const side=i%2===0?-1:1;
      const h=.58+rng()*.92;
      dummy.position.set(side*(1.25+rng()*.86),.055,-(S.start+.55+rng()*(i<3800?26:Math.min(S.length-1.1,75))));
      dummy.rotation.set((rng()-.5)*.45,rng()*Math.PI,(rng()-.5)*.5);dummy.scale.set(.8+rng()*.5,h,.8+rng()*.5);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);
      color.setHSL(.37+rng()*.13,.35+rng()*.34,.30+rng()*.29);grass.setColorAt(i,color);
    }
    grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;grass.computeBoundingSphere();
    for(let i=0;i<blooms;i++){
      const side=i%2===0?-1:1;dummy.position.set(side*(1.28+rng()*.81),.19+rng()*.15,-(S.start+.7+rng()*(i<430?27:Math.min(S.length-1.3,75))));
      const scale=.72+rng()*.45;dummy.scale.setScalar(scale);dummy.rotation.set(0,rng()*Math.PI,0);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);
    }
    flowers.instanceMatrix.needsUpdate=true;flowers.computeBoundingSphere();
    // One instanced mesh per window component avoids dozens of separate draw calls.
    const groups=[windowFrames.current,windowPanels.current,verticalBars.current,horizontalBars.current];
    for(let k=0;k<groups.length;k++){
      const mesh=groups[k];if(!mesh)continue;
      for(let i=0;i<RIBS.length*2;i++){
        const side=i%2===0?-1:1, z=RIBS[Math.floor(i/2)];
        const offset=[0,.048,.067,.078][k];
        dummy.position.set(side*(HALF-.036-offset),3.85+(k===3?-.62:0),-z);
        dummy.rotation.set(0,-side*Math.PI/2,0);dummy.scale.setScalar(1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    }
    const beams=ceilingBeams.current;if(beams){RIBS.forEach((d,i)=>{dummy.position.set(0,H-.25,-d);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();beams.setMatrixAt(i,dummy.matrix);});beams.instanceMatrix.needsUpdate=true;beams.computeBoundingSphere();}
    invalidate();
  },[invalidate]);
  return <group>
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*1.68,.028,-CENTER]} material={assets.soil}><boxGeometry args={[.92,.056,S.length-.4]}/></mesh>

    </group>)}
    {/* Repeated structural windows, placed between the artwork stations. */}
    <instancedMesh ref={windowFrames} args={[undefined,assets.frame,RIBS.length*2]}><boxGeometry args={[1.35,5.15,.07]}/></instancedMesh>
    <instancedMesh ref={windowPanels} args={[undefined,assets.windowMat,RIBS.length*2]}><planeGeometry args={[1.17,4.97]}/></instancedMesh>
    <instancedMesh ref={verticalBars} args={[undefined,assets.frame,RIBS.length*2]}><boxGeometry args={[.045,4.98,.03]}/></instancedMesh>
    <instancedMesh ref={horizontalBars} args={[undefined,assets.frame,RIBS.length*2]}><boxGeometry args={[1.18,.045,.03]}/></instancedMesh>
    <instancedMesh ref={grassRef} args={[assets.blade,assets.grassMat,count]} receiveShadow={false} castShadow={false}/>
    <instancedMesh ref={flowerRef} args={[undefined,undefined,blooms]} material={assets.flowerMat}>
      <icosahedronGeometry args={[.036,0]}/>
    </instancedMesh>
    <instancedMesh ref={ceilingBeams} args={[undefined,materials.trim,RIBS.length]}><boxGeometry args={[HALF*2,.22,.26]}/></instancedMesh>
    <pointLight position={[0,4.5,-(S.start+8.2)]} color={theme.palette.glow} intensity={13} distance={10} decay={2}/>
  </group>;
}

type Vec = [number,number,number];
type Instance = {p:Vec;s:Vec;r?:Vec;color?:string};
function Batch({geometry,material,instances}:{geometry:THREE.BufferGeometry;material:THREE.Material;instances:readonly Instance[]}) {
  const ref=useRef<THREE.InstancedMesh>(null);
  useEffect(()=>{const mesh=ref.current;return()=>{mesh?.dispose();};},[geometry,material,instances.length]);
  const invalidate=useThree(state=>state.invalidate);
  useEffect(()=>{
    const mesh=ref.current;if(!mesh)return;
    const item=new THREE.Object3D();
    instances.forEach((v,i)=>{
      item.position.set(...v.p);item.scale.set(...v.s);item.rotation.set(...(v.r??[0,0,0]));
      item.updateMatrix();mesh.setMatrixAt(i,item.matrix);
      if(v.color)mesh.setColorAt(i,new THREE.Color(v.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();invalidate();
  },[instances,invalidate,geometry,material]);
  return <instancedMesh ref={ref} args={[geometry,material,instances.length]} dispose={null}/>;
}
const rngFor=(initial:number)=>{let seed=initial;return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};};
function archShape(){
  const shape=new THREE.Shape();shape.moveTo(-.5,-.5);shape.lineTo(-.5,.24);shape.absarc(0,.24,.5,Math.PI,0,true);shape.lineTo(.5,-.5);shape.closePath();return new THREE.ShapeGeometry(shape,24);
}
function skyTexture(kind:"gold"|"violet"|"prism"|"cloud"){
  return texture((ctx,n)=>{
    const colors=kind==="gold"?["#ffe7a5","#f3cb76","#e8ab60"]:kind==="violet"?["#7562b2","#b5a4ee","#6257a2"]:kind==="prism"?["#223352","#6578a9","#baa2cc"]:["#8fc7f0","#c4e5fc","#e9ecff"];
    const g=ctx.createLinearGradient(0,0,0,n);g.addColorStop(0,colors[0]);g.addColorStop(.55,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    if(kind==="gold"){const sun=ctx.createRadialGradient(n*.52,n*.37,2,n*.52,n*.37,n*.48);sun.addColorStop(0,"rgba(255,255,235,.96)");sun.addColorStop(.37,"rgba(255,247,207,.65)");sun.addColorStop(1,"rgba(255,221,140,0)");ctx.fillStyle=sun;ctx.fillRect(0,0,n,n);}
    if(kind==="violet"){const aura=ctx.createRadialGradient(n*.5,n*.48,4,n*.5,n*.48,n*.49);aura.addColorStop(0,"rgba(248,239,255,.92)");aura.addColorStop(.35,"rgba(233,221,255,.52)");aura.addColorStop(1,"rgba(190,161,255,0)");ctx.fillStyle=aura;ctx.fillRect(0,0,n,n);}
    if(kind==="violet"||kind==="prism"){const rand=rngFor(773);for(let i=0;i<60;i++){ctx.fillStyle=i%4===0?"rgba(247,224,255,.7)":"rgba(239,248,255,.38)";ctx.beginPath();ctx.arc(rand()*n,rand()*n*.8,.4+rand()*1.3,0,Math.PI*2);ctx.fill();}}
    if(kind==="cloud"){const rand=rngFor(678);for(let i=0;i<32;i++){const x=rand()*n,y=n*.4+rand()*n*.63,r=24+rand()*51;const c=ctx.createRadialGradient(x,y,1,x,y,r);c.addColorStop(0,"rgba(255,255,255,.9)");c.addColorStop(.45,"rgba(247,249,255,.65)");c.addColorStop(1,"rgba(227,233,255,0)");ctx.fillStyle=c;ctx.fillRect(0,0,n,n);}}
  });
}
function cloudFloorTexture(){
  return texture((ctx,n)=>{
    ctx.fillStyle="#a6b6d6";ctx.fillRect(0,0,n,n);
    const rand=rngFor(8513);for(let i=0;i<47;i++){
      const x=rand()*n,y=rand()*n,r=15+rand()*48;
      for(const dx of [-n,0,n])for(const dy of [-n,0,n]){
        const a=x+dx,b=y+dy;const g=ctx.createRadialGradient(a,b,r*.08,a,b,r);
        g.addColorStop(0,"rgba(255,255,255,.92)");g.addColorStop(.48,"rgba(248,248,255,.48)");g.addColorStop(1,"rgba(225,229,251,0)");ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r);
      }
    }
  },[2,35]);
}
function FieldAtmosphere({theme,materials}:{theme:HubTheme;materials:HubCorridorMaterials}){
  const violet=theme.atmosphere==="violet-field";
  const assets=useMemo(()=>{
    const sky=skyTexture(violet?"violet":"gold");
    const portal=new THREE.MeshBasicMaterial({map:sky,toneMapped:false});
    const frame=new THREE.MeshStandardMaterial({color:violet?"#bda9f1":"#f7dfaa",roughness:.5});
    const luminous=new THREE.MeshBasicMaterial({color:violet?"#f5ecff":"#fff0b3",toneMapped:false});
    const ground=new THREE.MeshStandardMaterial({color:violet?"#54436f":"#8c9055",roughness:1});
    const leaf=new THREE.MeshStandardMaterial({color:"#ffffff",side:THREE.DoubleSide,roughness:.85});
    const blossom=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.7,emissive:violet?"#503b71":"#5b4918",emissiveIntensity:.3});
    const box=new THREE.BoxGeometry(1,1,1), cylinder=new THREE.CylinderGeometry(.5,.5,1,14), arch=archShape(), plane=new THREE.PlaneGeometry(1,1);
    const blade=new THREE.BufferGeometry();blade.setAttribute("position",new THREE.Float32BufferAttribute([-.052,0,0,.052,0,0,0,1,.18],3));blade.computeVertexNormals();
    const flower=new THREE.IcosahedronGeometry(.5,1);
    return {sky,portal,frame,luminous,ground,leaf,blossom,box,cylinder,arch,plane,blade,flower};
  },[violet]);
  useEffect(()=>()=>{Object.values(assets).forEach(v=>v.dispose());},[assets]);
  const scene=useMemo(()=>{
    const panes:Instance[]=[],rims:Instance[]=[],columns:Instance[]=[],caps:Instance[]=[],beams:Instance[]=[],leaves:Instance[]=[],flowers:Instance[]=[];
    for(const d of RIBS){
      beams.push({p:[0,H-.30,-d],s:[HALF*2,.28,.33]});
      for(const side of [-1,1]){
        const y=violet?3.62:4.0,r:Vec=[0,-side*Math.PI/2,0];
        rims.push({p:[side*(HALF-.048),y,-d],s:[violet?1.84:2.18,violet?4.85:5.82,1],r});
        panes.push({p:[side*(HALF-.064),y,-d],s:[violet?1.61:1.96,violet?4.57:5.53,1],r});
        if(violet){caps.push({p:[side*(HALF-.08),1.3,-d],s:[.10,.10,1.64]});}
        else for(const shift of [-.79,.79]){
          columns.push({p:[side*(HALF-.23),H/2,-d+shift],s:[.33,H-.2,.33]});
          caps.push({p:[side*(HALF-.23),H-.32,-d+shift],s:[.55,.23,.55]});
        }
      }
    }
    const rand=rngFor(violet?8371:2427);
    const leafColors=violet?["#69529a","#8272bb","#a393cf","#554178"]:["#899648","#c5ad5d","#b5ab70","#717e39"];
    const flowerColors=violet?["#e7c4ff","#ad8fe6","#ece5ff","#c19aeb"]:["#fff4cd","#efcc6c","#ebbc68"];
    for(let i=0;i<4000;i++){
      const side=i%2===0?-1:1,d=S.start+.65+rand()*(i<3000?36:84);
      const x=side*(1.17+rand()*.86),h=.20+rand()*.31;
      leaves.push({p:[x,.055,-d],s:[.6+rand()*.55,h,1],r:[(rand()-.5)*.38,rand()*Math.PI,(rand()-.5)*.48],color:leafColors[i%leafColors.length]});
      if(i%7===0)flowers.push({p:[x,h+.045,-d],s:[.10,.075,.10],color:flowerColors[i%flowerColors.length]});
    }
    return {panes,rims,columns,caps,beams,leaves,flowers};
  },[violet]);
  return <group>
    {[-1,1].map(side=><mesh key={side} position={[side*1.63,.029,-CENTER]} material={assets.ground}><boxGeometry args={[1.03,.058,S.length-.4]}/></mesh>)}
    <Batch geometry={violet?assets.arch:assets.plane} material={violet?assets.luminous:assets.frame} instances={scene.rims}/>
    <Batch geometry={violet?assets.arch:assets.plane} material={assets.portal} instances={scene.panes}/>
    {!violet&&<Batch geometry={assets.cylinder} material={assets.frame} instances={scene.columns}/>}
    <Batch geometry={assets.box} material={assets.frame} instances={scene.caps}/>
    <Batch geometry={assets.box} material={materials.trim} instances={scene.beams}/>
    <Batch geometry={assets.blade} material={assets.leaf} instances={scene.leaves}/>
    <Batch geometry={assets.flower} material={assets.blossom} instances={scene.flowers}/>
    <pointLight position={[0,5.7,-(S.start+7)]} color={violet?"#cab6ff":"#ffd18b"} intensity={violet?25:65} decay={2} distance={18}/>
  </group>;
}
function PrismAtmosphere({materials}:{materials:HubCorridorMaterials}){
  const assets=useMemo(()=>{
    const sky=skyTexture("prism");const glass=new THREE.MeshBasicMaterial({map:sky,toneMapped:false});
    const iridescent=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.23,metalness:.25,emissive:"#3c436a",emissiveIntensity:.35});
    const beams=new THREE.MeshStandardMaterial({color:"#b4b5da",roughness:.37,metalness:.25});
    const lights=new THREE.MeshBasicMaterial({color:"#ffffff",toneMapped:false});
    const box=new THREE.BoxGeometry(1,1,1), diamond=new THREE.OctahedronGeometry(.5,0), plane=new THREE.PlaneGeometry(1,1), star=new THREE.IcosahedronGeometry(.5,0);
    return {sky,glass,iridescent,beams,lights,box,diamond,plane,star};
  },[]);
  useEffect(()=>()=>{Object.values(assets).forEach(v=>v.dispose());},[assets]);
  const scene=useMemo(()=>{
    const ribs:Instance[]=[],panels:Instance[]=[],bars:Instance[]=[],prisms:Instance[]=[],stars:Instance[]=[];
    const spectrum=["#9ce5f0","#ceadf0","#f4b4d1","#aec2f6","#a2dfce"];
    for(let i=0;i<RIBS.length;i++){
      const d=RIBS[i];
      ribs.push({p:[0,H-.24,-d],s:[HALF*2,.32,.24]});
      prisms.push({p:[0,H-1.18,-d],s:[.59,1.06,.59],r:[0,Math.PI/4+i*.35,0],color:spectrum[i%spectrum.length]});
      for(const side of [-1,1]){
        const r:Vec=[0,-side*Math.PI/2,0];
        panels.push({p:[side*(HALF-.043),4.12,-d],s:[1.55,5.37,1],r});
        for(let j=0;j<5;j++)bars.push({p:[side*(HALF-.072),4.12,-d+(j-2)*.29],s:[.035,5.32,.14],r,color:spectrum[(i+j)%spectrum.length]});
      }
    }
    const rand=rngFor(2389);for(let i=0;i<435;i++){const d=S.start+rand()*105;const size=.018+rand()*.05;stars.push({p:[(rand()-.5)*4.12,H-.034,-d],s:[size,size,size],color:spectrum[i%5]});}
    return {ribs,panels,bars,prisms,stars};
  },[]);
  return <group>
    <Batch geometry={assets.plane} material={assets.glass} instances={scene.panels}/>
    <Batch geometry={assets.box} material={assets.beams} instances={scene.ribs}/>
    <Batch geometry={assets.box} material={assets.lights} instances={scene.bars}/>
    <Batch geometry={assets.diamond} material={assets.iridescent} instances={scene.prisms}/>
    <Batch geometry={assets.star} material={assets.lights} instances={scene.stars}/>
    <pointLight position={[0,H-1.55,-(S.start+7)]} color="#aaaaff" intensity={30} decay={2} distance={22}/>
    <pointLight position={[0,H-1.55,-(S.start+15)]} color="#ffe1f2" intensity={18} decay={2} distance={14}/>
  </group>;
}
function CloudAtmosphere({materials}:{materials:HubCorridorMaterials}){
  const assets=useMemo(()=>{
    const sky=skyTexture("cloud"),cloud=cloudFloorTexture();
    const glass=new THREE.MeshBasicMaterial({map:sky,toneMapped:false});
    const carpet=new THREE.MeshStandardMaterial({map:cloud,roughness:.97,emissive:"#b6c9e2",emissiveIntensity:.18});
    const puff=new THREE.MeshStandardMaterial({color:"#e8effb",roughness:1,emissive:"#c6d6eb",emissiveIntensity:.15});
    const seat=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:.6});
    const chrome=new THREE.MeshStandardMaterial({color:"#c9bccc",roughness:.37,metalness:.22});
    const box=new THREE.BoxGeometry(1,1,1),plane=new THREE.PlaneGeometry(1,1),sphere=new THREE.SphereGeometry(.5,12,8),leg=new THREE.CylinderGeometry(.5,.5,1,8);
    return {sky,cloud,glass,carpet,puff,seat,chrome,box,plane,sphere,leg};
  },[]);
  useEffect(()=>()=>{Object.values(assets).forEach(v=>v.dispose());},[assets]);
  const scene=useMemo(()=>{
    const windows:Instance[]=[],grids:Instance[]=[],seats:Instance[]=[],backs:Instance[]=[],legs:Instance[]=[],puffs:Instance[]=[];
    for(const d of RIBS){
      grids.push({p:[0,H-.08,-d],s:[HALF*2,.08,.075]});
      for(const side of [-1,1]){
        const r:Vec=[0,-side*Math.PI/2,0];
        windows.push({p:[side*(HALF-.045),4.12,-d],s:[1.78,5.45,1],r});
        grids.push({p:[side*(HALF-.062),4.12,-d],s:[.06,5.43,.07]});
        grids.push({p:[side*(HALF-.065),3.85,-d],s:[.06,.06,1.8]});
        if(d>55)continue;
        for(const shift of [-.56,.56]){
          const z=-d+shift,x=side*1.71,c=shift<0?"#e5b2c6":"#f4d8de";
          seats.push({p:[x,.49,z],s:[.61,.14,.55],color:c});
          backs.push({p:[side*1.97,.87,z],s:[.13,.63,.55],color:c});
          for(const sx of [-1,1])for(const sz of [-1,1])legs.push({p:[x+sx*.21,.24,z+sz*.19],s:[.035,.45,.035]});
        }
      }
    }
    for(const x of [-1.66,-.83,0,.83,1.66])grids.push({p:[x,H-.08,-CENTER],s:[.075,.08,S.length]});
    const rand=rngFor(4671);for(let i=0;i<250;i++){
      const side=i%2===0?-1:1,d=S.start+.7+rand()*65;
      puffs.push({p:[side*(1.25+rand()*.75),.035,-d],s:[.55+rand()*.65,.22+rand()*.21,.5+rand()*1.1]});
    }
    return {windows,grids,seats,backs,legs,puffs};
  },[]);
  return <group>
    {[-1,1].map(side=><mesh key={side} position={[side*1.57,.012,-CENTER]} rotation={[-Math.PI/2,0,0]} material={assets.carpet}><planeGeometry args={[1.23,S.length-.5]}/></mesh>)}
    <mesh position={[0,.029,-CENTER]} rotation={[-Math.PI/2,0,0]} material={assets.carpet}><planeGeometry args={[1.66,S.length-.5]}/></mesh>
    <Batch geometry={assets.plane} material={assets.glass} instances={scene.windows}/>
    <Batch geometry={assets.box} material={materials.trim} instances={scene.grids}/>
    <Batch geometry={assets.box} material={assets.seat} instances={scene.seats}/>
    <Batch geometry={assets.box} material={assets.seat} instances={scene.backs}/>
    <Batch geometry={assets.leg} material={assets.chrome} instances={scene.legs}/>
    <Batch geometry={assets.sphere} material={assets.puff} instances={scene.puffs}/>
    <pointLight position={[0,H-1.8,-(S.start+8)]} color="#e5efff" intensity={43} decay={2} distance={22}/>
  </group>;
}

export function DreamcoreLayers({theme,materials}:{theme:HubTheme;materials:HubCorridorMaterials}) {
  if(theme.atmosphere==="poolrooms")return <Poolroom materials={materials}/>;
  if(theme.atmosphere==="blue-garden")return <Garden theme={theme} materials={materials}/>;
  if(theme.atmosphere==="golden-field"||theme.atmosphere==="violet-field")return <FieldAtmosphere theme={theme} materials={materials}/>;
  if(theme.atmosphere==="prism-night")return <PrismAtmosphere materials={materials}/>;
  if(theme.atmosphere==="cloud-room")return <CloudAtmosphere materials={materials}/>;
  return null;
}