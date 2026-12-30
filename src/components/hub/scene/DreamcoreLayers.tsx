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
  },[1,27]);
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
    const map=ceramicTexture("#d5bbd0","#a38b9d",[7,54]);const waterMap=waterTexture();
    const vault=new THREE.MeshStandardMaterial({map,roughness:.36,metalness:.02,side:THREE.BackSide});
    const water=new THREE.MeshStandardMaterial({map:waterMap,roughness:.12,metalness:.12,emissive:"#187c87",emissiveIntensity:.28});
    const rim=new THREE.MeshStandardMaterial({color:"#b3d5d6",roughness:.28,metalness:.03});
    const abyss = new THREE.MeshBasicMaterial({color:"#17404e",fog:false});
    const shape = new THREE.Shape();shape.moveTo(-1.2,0);shape.lineTo(-1.2,3.6);shape.absarc(0,3.6,1.2,Math.PI,0,true);shape.lineTo(1.2,0);shape.closePath();
    const opening = new THREE.ShapeGeometry(shape,24);
    return {map,waterMap,vault,water,rim,abyss,opening};
  },[]);
  useEffect(()=>()=>{assets.map.dispose();assets.waterMap.dispose();assets.vault.dispose();assets.water.dispose();assets.rim.dispose();assets.abyss.dispose();assets.opening.dispose();},[assets]);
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
    <mesh position={[0,0,-(S.end-.075)]} geometry={assets.opening} material={assets.abyss}/>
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
    const endMat = new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false});
    const blade=new THREE.BufferGeometry();blade.setAttribute("position",new THREE.Float32BufferAttribute([-.035,0,0,.035,0,0,-.018,.18,.018,.018,.18,.018,.0,.33,.08],3));blade.setIndex([0,1,2,1,3,2,2,3,4]);blade.computeVertexNormals();
    return {map,windowMat,frame,grassMat,flowerMat,soil,endMat,blade};
  },[]);
  useEffect(()=>()=>{assets.map.dispose();for(const v of [assets.windowMat,assets.frame,assets.grassMat,assets.flowerMat,assets.soil,assets.endMat])v.dispose();assets.blade.dispose();},[assets]);
  const count=5200, blooms=580;
  useEffect(()=>{
    const grass=grassRef.current, flowers=flowerRef.current;if(!grass||!flowers)return;
    let seed=1441;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const dummy=new THREE.Object3D(), color=new THREE.Color();
    for(let i=0;i<count;i++){
      const side=i%2===0?-1:1;
      const h=.58+rng()*.92;
      dummy.position.set(side*(1.25+rng()*.86),.055,-(S.start+.55+rng()*(i<3800?26:S.length-1.1)));
      dummy.rotation.set((rng()-.5)*.45,rng()*Math.PI,(rng()-.5)*.5);dummy.scale.set(.8+rng()*.5,h,.8+rng()*.5);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);
      color.setHSL(.37+rng()*.13,.35+rng()*.34,.30+rng()*.29);grass.setColorAt(i,color);
    }
    grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;grass.computeBoundingSphere();
    for(let i=0;i<blooms;i++){
      const side=i%2===0?-1:1;dummy.position.set(side*(1.28+rng()*.81),.19+rng()*.15,-(S.start+.7+rng()*(i<430?27:S.length-1.3)));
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
    <mesh position={[0,3.5,-(S.end-.09)]} material={assets.endMat}><planeGeometry args={[2.25,5.4]}/></mesh>
  </group>;
}

export function DreamcoreLayers({theme,materials}:{theme:HubTheme;materials:HubCorridorMaterials}) {
  if(theme.atmosphere==="poolrooms")return <Poolroom materials={materials}/>;
  if(theme.atmosphere==="blue-garden")return <Garden theme={theme} materials={materials}/>;
  return null;
}