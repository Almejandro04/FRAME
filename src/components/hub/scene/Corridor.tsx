"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HUB_SPACE } from "@/data/hubSpace";
import type { DoorSlot, Heading } from "@/data/hubSpace";
import { yawForHeading } from "@/data/hubSpace";
import {
  END_WALL,
  getThemeWorks,
  type HubMotif,
  type HubTheme,
  type WorkPlacement,
} from "@/data/hubThemes";
import type { Artwork } from "@/data/works";
import { BAY_PLAN, layoutBays, layoutDistantDisplays, tailDistances, type BayPlacement } from "@/data/hubBays";
import { useCorridorMaterials, type HubCorridorMaterials } from "./hubMaterials";
import { DreamcoreLayers } from "./DreamcoreLayers";

const S = HUB_SPACE;
const START = S.corridor.start;
const LENGTH = S.corridor.length;
const END = S.corridor.end;
const HALF = S.corridor.halfWidth;
const H = S.corridor.height;
const CENTER = START + LENGTH / 2;

/* -------------------------------------------------------------------------- */
/* Geometrías de nervaduras según el motivo del tema                           */
/* -------------------------------------------------------------------------- */

function centeredExtrude(shape: THREE.Shape, depth: number): THREE.ExtrudeGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function createRoundBandGeometry(outer: number, inner: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-outer, 0);
  shape.absarc(0, 0, outer, Math.PI, 0, true);
  shape.lineTo(inner, 0);
  shape.absarc(0, 0, inner, 0, Math.PI, false);
  shape.closePath();
  return centeredExtrude(shape, depth);
}

function pushArc(points: [number, number][], cx: number, radius: number, from: number, to: number, steps: number) {
  for (let i = 0; i <= steps; i += 1) {
    const angle = from + ((to - from) * i) / steps;
    points.push([cx + radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
}

/** Arco ojival (apuntado) construido con dos arcos circulares simétricos. */
function createPointedBandGeometry(halfWidth: number, rise: number, band: number, depth: number): THREE.ExtrudeGeometry {
  const points: [number, number][] = [];
  const steps = 14;
  const outerCx = (rise * rise - halfWidth * halfWidth) / (2 * halfWidth);
  const outerR = halfWidth + outerCx;
  const outerApex = Math.atan2(rise, -outerCx);

  const innerHalf = halfWidth - band;
  const innerRise = rise - band * 1.25;
  const innerCx = (innerRise * innerRise - innerHalf * innerHalf) / (2 * innerHalf);
  const innerR = innerHalf + innerCx;
  const innerApex = Math.atan2(innerRise, -innerCx);

  // Curva exterior: izquierda → cúspide → derecha.
  pushArc(points, outerCx, outerR, Math.PI, outerApex, steps);
  pushArc(points, -outerCx, outerR, Math.PI - outerApex, 0, steps);
  // Curva interior: derecha → cúspide → izquierda.
  pushArc(points, -innerCx, innerR, 0, Math.PI - innerApex, steps);
  pushArc(points, innerCx, innerR, innerApex, Math.PI, steps);

  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  return centeredExtrude(shape, depth);
}

interface RibGeometrySet {
  readonly band: THREE.ExtrudeGeometry | null;
  readonly pointed: THREE.ExtrudeGeometry | null;
}

function useRibGeometries(motif: HubMotif): RibGeometrySet {
  const geometries = useMemo(() => {
    if (motif === "arcos" || motif === "medallones") {
      return { band: createRoundBandGeometry(HALF, HALF - 0.26, 0.42), pointed: null };
    }
    if (motif === "ojivas") {
      return { band: null, pointed: createPointedBandGeometry(HALF, 2.95, 0.3, 0.42) };
    }
    return { band: null, pointed: null };
  }, [motif]);
  useEffect(() => () => { geometries.band?.dispose(); geometries.pointed?.dispose(); }, [geometries]);
  return geometries;
}

/** Una nervadura / marco rítmico del pasaje, a una distancia `distance` del centro. */
function Rib({
  distance,
  motif,
  materials,
  geometries,
}: {
  readonly distance: number;
  readonly motif: HubMotif;
  readonly materials: HubCorridorMaterials;
  readonly geometries: RibGeometrySet;
}) {
  const z = -distance;
  const pierX = HALF - 0.16;
  const pierHeight = H;
  const hasRoundBand = motif === "arcos" || motif === "medallones";
  const roundSpring = H - HALF;

  return (
    <group position={[0, 0, z]}>
      {/* Pilastras adosadas a ambos muros. */}
      <mesh position={[-pierX, pierHeight / 2, 0]} material={materials.trim} castShadow receiveShadow>
        <boxGeometry args={[0.32, pierHeight, 0.46]} />
      </mesh>
      <mesh position={[pierX, pierHeight / 2, 0]} material={materials.trim} castShadow receiveShadow>
        <boxGeometry args={[0.32, pierHeight, 0.46]} />
      </mesh>
      {/* Basas y capiteles de bronce. */}
      {[-pierX, pierX].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.16, 0]} material={materials.frameGold}>
            <boxGeometry args={[0.42, 0.32, 0.56]} />
          </mesh>
          <mesh position={[x, H - 0.42, 0]} material={materials.frameGold}>
            <boxGeometry args={[0.42, 0.24, 0.56]} />
          </mesh>
        </group>
      ))}

      {hasRoundBand && geometries.band ? (
        <mesh geometry={geometries.band} material={materials.trim} position={[0, roundSpring, 0]} castShadow receiveShadow />
      ) : null}

      {motif === "medallones" ? (
        <group position={[0, H - 0.72, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.frameGold}>
            <cylinderGeometry args={[0.36, 0.36, 0.16, 28]} />
          </mesh>
          <mesh position={[0, 0, 0.085]} material={materials.strip}>
            <circleGeometry args={[0.21, 24]} />
          </mesh>
          <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]} material={materials.strip}>
            <circleGeometry args={[0.21, 24]} />
          </mesh>
        </group>
      ) : null}

      {motif === "ojivas" && geometries.pointed ? (
        <mesh geometry={geometries.pointed} material={materials.trim} position={[0, H - 2.95, 0]} castShadow receiveShadow />
      ) : null}

      {motif === "celosia" ? (
        <group>
          <mesh position={[0, H - 0.22, 0]} material={materials.trim} castShadow>
            <boxGeometry args={[HALF * 2, 0.44, 0.46]} />
          </mesh>
          {[0, 1, 2].map((step) => {
            const width = 3.6 - step * 0.8;
            return (
              <group key={step}>
                <mesh position={[0, H - 0.68 - step * 0.42, 0]} material={materials.trim} castShadow>
                  <boxGeometry args={[width, 0.2, 0.34]} />
                </mesh>
                {[-1, 1].map((sign) => (
                  <mesh key={sign} position={[sign * (width / 2 - 0.12), H - 0.91 - step * 0.42, 0]} material={materials.frameGold}>
                    <boxGeometry args={[0.1, 0.28, 0.24]} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
      ) : null}

      {motif === "nichos" ? (
        <group>
          <mesh position={[0, H - 0.3, 0]} material={materials.trim} castShadow>
            <boxGeometry args={[HALF * 2, 0.6, 0.5]} />
          </mesh>
          <mesh position={[0, H - 0.7, 0]} material={materials.frameGold}>
            <boxGeometry args={[3.2, 0.12, 0.36]} />
          </mesh>
          {[-pierX, pierX].map((x) => (
            <mesh key={x} position={[x, H - 1.0, 0]} material={materials.trim} castShadow>
              <boxGeometry args={[0.52, 0.36, 0.62]} />
            </mesh>
          ))}
          <mesh position={[0, H - 1.02, -0.02]} material={materials.frameGold}>
            <boxGeometry args={[1.1, 0.08, 0.2]} />
          </mesh>
        </group>
      ) : null}

      {motif === "ondas" ? (
        <group>
          {[0, 1, 2, 3, 4].map((index) => (
            <mesh
              key={index}
              position={[0, H - 0.36 - index * 0.3, 0]}
              rotation={[0, 0, (index % 2 === 0 ? 1 : -1) * 0.16]}
              material={index % 2 === 0 ? materials.trim : materials.frameGold}
              castShadow
            >
              <boxGeometry args={[HALF * 2 - 0.5, 0.085, 0.38]} />
            </mesh>
          ))}
        </group>
      ) : null}

      {motif === "velas" ? (
        <group>
          {[-1, 1].map((sign) => (
            <mesh
              key={sign}
              position={[sign * 0.82, H - 1.55, 0]}
              rotation={[0, 0, sign * 0.58]}
              material={materials.trim}
              castShadow
            >
              <boxGeometry args={[0.16, 3.4, 0.36]} />
            </mesh>
          ))}
          <mesh position={[0, H - 0.92, 0]} material={materials.frameGold}>
            <boxGeometry args={[0.12, 1.84, 0.16]} />
          </mesh>
          <mesh position={[0, H - 0.18, 0]} material={materials.frameGold}>
            <sphereGeometry args={[0.2, 14, 10]} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Lienzo enmarcado (proporción original, color sin tocar)                     */
/* -------------------------------------------------------------------------- */

function useArtworkTexture(work: Artwork) {
  // Textures load independently and are disposed when a search page or theme changes.
  // The frame remains visible if an external source becomes unavailable.
  const invalidate=useThree(state=>state.invalidate);
  const [asset,setAsset]=useState<{image:string;texture:THREE.Texture}|null>(null);
  useEffect(()=>{
    let cancelled=false;
    const loader=new THREE.TextureLoader();
    const texture=loader.load(work.image,loaded=>{
      if(cancelled)return;
      loaded.colorSpace=THREE.SRGBColorSpace;
      loaded.anisotropy=8;
      loaded.wrapS=THREE.ClampToEdgeWrapping;loaded.wrapT=THREE.ClampToEdgeWrapping;
      loaded.minFilter=THREE.LinearMipmapLinearFilter;loaded.magFilter=THREE.LinearFilter;
      loaded.needsUpdate=true;setAsset({image:work.image,texture:loaded});invalidate();
    },undefined,()=>{if(!cancelled){setAsset(null);invalidate();}});
    return()=>{cancelled=true;texture.dispose();};
  },[work.image,invalidate]);
  return asset?.image===work.image?asset.texture:null;

}

function FramedWork({
  placement,
  materials,
  texture,
}: {
  readonly placement: WorkPlacement;
  readonly materials: Pick<HubCorridorMaterials, "frame" | "frameGold">;
  readonly texture: THREE.Texture | null;
}) {
  const { work, x, y, width, height } = placement;
  const border = END_WALL.frameBorder;
  const lip = 0.018;
  const depth = 0.12;
  const outerW = width + border * 2;
  const outerH = height + border * 2;

  return (
    <group position={[x, y, 0]}>
      {/* Respaldo y lienzo: material sin sombrear ni niebla para conservar el color. */}
      <mesh position={[0, 0, -0.022]} material={materials.frame}>
        <boxGeometry args={[width + 0.03, height + 0.03, 0.04]} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial key={texture?work.image:"placeholder"} map={texture} color={texture?"#ffffff":"#cfc9bd"} toneMapped={false} fog={true} />
      </mesh>
      {/* Marco: barras superior e inferior a lo ancho; laterales solo a la altura del lienzo. */}
      <mesh position={[0, height / 2 + border / 2, depth / 2]} material={materials.frame} castShadow>
        <boxGeometry args={[outerW, border, depth]} />
      </mesh>
      <mesh position={[0, -(height / 2 + border / 2), depth / 2]} material={materials.frame} castShadow>
        <boxGeometry args={[outerW, border, depth]} />
      </mesh>
      <mesh position={[-(width / 2 + border / 2), 0, depth / 2]} material={materials.frame} castShadow>
        <boxGeometry args={[border, height, depth]} />
      </mesh>
      <mesh position={[width / 2 + border / 2, 0, depth / 2]} material={materials.frame} castShadow>
        <boxGeometry args={[border, height, depth]} />
      </mesh>
      {/* Junquillo interior dorado. */}
      <mesh position={[0, height / 2 + lip / 2, depth + 0.004]} material={materials.frameGold}>
        <boxGeometry args={[width + lip * 2, lip, 0.016]} />
      </mesh>
      <mesh position={[0, -(height / 2 + lip / 2), depth + 0.004]} material={materials.frameGold}>
        <boxGeometry args={[width + lip * 2, lip, 0.016]} />
      </mesh>
      <mesh position={[-(width / 2 + lip / 2), 0, depth + 0.004]} material={materials.frameGold}>
        <boxGeometry args={[lip, height, 0.016]} />
      </mesh>
      <mesh position={[width / 2 + lip / 2, 0, depth + 0.004]} material={materials.frameGold}>
        <boxGeometry args={[lip, height, 0.016]} />
      </mesh>
    </group>
  );
}

/** Share the real work's texture with its scenic copies: no additional image requests.
 * Distant frames use two meshes and no shadows, lights or interaction. */
function ArtworkAndScenery({ bay, distant, materials }: {
  readonly bay: BayPlacement;
  readonly distant: readonly BayPlacement[];
  readonly materials: HubCorridorMaterials;
}) {
  const texture = useArtworkTexture(bay.work);
  const positionFor = (p: BayPlacement): [number, number, number] =>
    [p.side * BAY_PLAN.wallPlane, 0, -p.distance];
  return <>
    <group name={`bay-${bay.station}`} position={positionFor(bay)} rotation={[0, -bay.side * Math.PI / 2, 0]}>
      <FramedWork placement={bay} materials={materials} texture={texture}/>
      <mesh position={[0, bay.y, 0.002]} material={materials.accentGlow} renderOrder={1}>
        <planeGeometry args={[bay.width + 1.1, bay.height + 1.2]} />
      </mesh>
    </group>
    {distant.map(copy => (
      <group key={copy.distance} name="scenic-artwork" position={positionFor(copy)} rotation={[0, -copy.side * Math.PI / 2, 0]}>
        <mesh position={[0, copy.y, 0.01]} material={materials.frame}>
          <boxGeometry args={[copy.width + 2 * BAY_PLAN.frameBorder, copy.height + 2 * BAY_PLAN.frameBorder, 0.08]} />
        </mesh>
        <mesh position={[0, copy.y, 0.052]}>
          <planeGeometry args={[copy.width, copy.height]} />
          <meshBasicMaterial key={texture ? bay.work.image : "placeholder"} map={texture} color={texture ? "#ffffff" : "#cfc9bd"} toneMapped={false} fog={true} />
        </mesh>
      </group>
    ))}
  </>;
}

function ArtworksInBays({ works, materials }: {
  readonly works: readonly Artwork[];
  readonly materials: HubCorridorMaterials;
}) {
  const bays = useMemo(() => layoutBays(works), [works]);
  const distant = useMemo(() => layoutDistantDisplays(works), [works]);
  return <>{bays.map(bay => (
    <ArtworkAndScenery key={bay.work.id} bay={bay} distant={distant.filter(copy => copy.work === bay.work)} materials={materials}/>
  ))}</>;
}

/** Remote ribs use at most two instanced draw calls per corridor. */
function TailRibs({ materials, geometries, motif }: {
  readonly materials: HubCorridorMaterials; readonly geometries: RibGeometrySet; readonly motif: HubMotif;
}) {
  const piers = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const offsets = useMemo(tailDistances, []);
  const arch = motif === "ojivas" ? geometries.pointed : geometries.band;
  useEffect(() => {
    const matrix = new THREE.Matrix4();
    offsets.forEach((d, i) => {
      piers.current?.setMatrixAt(2*i, matrix.makeTranslation(-HALF+0.16, H/2, -d));
      piers.current?.setMatrixAt(2*i+1, matrix.makeTranslation(HALF-0.16, H/2, -d));
      const y = arch ? H - (motif === "ojivas" ? 2.95 : HALF) : H-0.24;
      crowns.current?.setMatrixAt(i, matrix.makeTranslation(0,y,-d));
    });
    for (const mesh of [piers.current,crowns.current]) if (mesh) {
      mesh.instanceMatrix.needsUpdate=true; mesh.computeBoundingSphere();
    }
    invalidate();
  }, [arch, invalidate, motif, offsets]);
  return <>
    <instancedMesh ref={piers} args={[undefined, materials.trim, offsets.length*2]}>
      <boxGeometry args={[0.32,H,0.46]}/>
    </instancedMesh>
    <instancedMesh key={arch ? "arch" : "beam"} ref={crowns} args={[arch ?? undefined,materials.trim,offsets.length]}>
      {!arch && <boxGeometry args={[HALF*2,0.48,0.46]}/>}
    </instancedMesh>
  </>;
}

/* -------------------------------------------------------------------------- */
/* Pasaje completo                                                             */
/* -------------------------------------------------------------------------- */

export function Corridor({
  slot,
  heading,
  theme,
}: {
  readonly slot: DoorSlot;
  readonly heading: Heading;
  readonly theme: HubTheme;
}) {
  const materials = useCorridorMaterials(theme);
  const works = useMemo(() => getThemeWorks(theme), [theme]);
  const ribGeometries = useRibGeometries(theme.motif);
  const rotation = yawForHeading(heading);
  const stripLength = S.corridor.ceilingStrip.to - S.corridor.ceilingStrip.from;
  const stripZ = -(START + (S.corridor.ceilingStrip.from + S.corridor.ceilingStrip.to) / 2);
  const dadoH = S.corridor.dadoHeight;
  const runnerW = S.corridor.runnerHalfWidth;

  // Las claves de tema remontan las texturas y materiales al retematizar.
  return (
    <group rotation={[0, rotation, 0]} userData={{ slot, theme: theme.id }}>
      {/* Suelo, techo, muros laterales y pared del fondo. */}
      {/* The nocturnal corridor uses its own artificial light; the atrium's
          daylight shadow map must not project stray silhouettes onto its tiles. */}
      <mesh position={[0, -0.15, -CENTER]} material={materials.floor} receiveShadow={theme.atmosphere !== "prism-night"}>
        <boxGeometry args={[HALF * 2 + 0.6, 0.3, LENGTH + 0.2]} />
      </mesh>
      <mesh position={[0, H + 0.15, -CENTER]} material={materials.ceiling} receiveShadow>
        <boxGeometry args={[HALF * 2 + 0.6, 0.3, LENGTH + 0.2]} />
      </mesh>
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh position={[sign * (HALF + 0.2), H / 2, -CENTER]} material={materials.wall} receiveShadow>
            <boxGeometry args={[0.4, H + 0.4, LENGTH]} />
          </mesh>
          <mesh position={[sign * (HALF - 0.035), dadoH / 2, -CENTER]} material={materials.dado} receiveShadow>
            <boxGeometry args={[0.07, dadoH, LENGTH]} />
          </mesh>
          <mesh position={[sign * (HALF - 0.055), dadoH + 0.04, -CENTER]} material={materials.frameGold}>
            <boxGeometry args={[0.11, 0.08, LENGTH]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, H / 2, -(END + 0.225)]} material={materials.wall} receiveShadow>
        <boxGeometry args={[HALF * 2 + 0.8, H + 0.6, 0.45]} />
      </mesh>
      <mesh position={[0, dadoH / 2, -(END - 0.03)]} material={materials.dado} receiveShadow>
        <boxGeometry args={[HALF * 2 - 0.02, dadoH, 0.06]} />
      </mesh>
      <mesh position={[0, dadoH + 0.04, -(END - 0.045)]} material={materials.frameGold}>
        <boxGeometry args={[HALF * 2 - 0.02, 0.08, 0.1]} />
      </mesh>

      {/* Alfombra / bandeja de piedra con filetes dorados que guía la mirada. */}
      <mesh position={[0, 0.012, -CENTER]} material={materials.runner} receiveShadow={theme.atmosphere !== "prism-night"}>
        <boxGeometry args={[runnerW * 2, 0.024, LENGTH - 1.2]} />
      </mesh>
      {[-1, 1].map((sign) => (
        <mesh key={sign} position={[sign * runnerW, 0.016, -CENTER]} material={materials.frameGold}>
          <boxGeometry args={[0.065, 0.03, LENGTH - 1.2]} />
        </mesh>
      ))}

      {/* Luz cenital continua y su marco. */}
      {!theme.atmosphere && <>
      <mesh position={[0, H - 0.03, stripZ]} material={materials.strip}>
        <boxGeometry args={[S.corridor.ceilingStrip.width, 0.03, stripLength]} />
      </mesh>
      {[-1, 1].map((sign) => (
        <mesh key={sign} position={[sign * (S.corridor.ceilingStrip.width / 2 + 0.08), H - 0.055, stripZ]} material={materials.trim}>
          <boxGeometry args={[0.14, 0.1, stripLength + 0.2]} />
        </mesh>
      ))}
      </>}
      {/* The painting positions never depend on the atmosphere. */}
      <ArtworksInBays works={works} materials={materials} />


      {/* Nervaduras rítmicas: geometría propia por motivo. */}
      {!["blue-garden","golden-field","violet-field","cloud-room","prism-night"].includes(theme.atmosphere ?? "") && S.corridor.ribOffsets.map((offset) => (
        <Rib
          key={`${theme.motif}-${offset}`}
          distance={START + offset}
          motif={theme.motif}
          materials={materials}
          geometries={ribGeometries}
        />
      ))}

      {!["blue-garden","golden-field","violet-field","cloud-room","prism-night"].includes(theme.atmosphere ?? "") && <TailRibs materials={materials} geometries={ribGeometries} motif={theme.motif} />}
      <DreamcoreLayers theme={theme} materials={materials} />

      {/* Luz principal del pasaje. */}
      <pointLight
        position={[0, H - 1.3, -(START + 10.5)]}
        color={theme.palette.light}
        intensity={theme.atmosphere === "poolrooms" ? 29 : theme.atmosphere === "blue-garden" ? 48 : 68}
        distance={34}
        decay={2}
      />
    </group>
  );
}
