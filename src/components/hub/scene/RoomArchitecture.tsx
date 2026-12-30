"use client";

import { useMemo } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { HEADINGS, HUB_SPACE } from "@/data/hubSpace";
import type { DoorSlot } from "@/data/hubSpace";
import type { HubRoomMaterials } from "./hubMaterials";

const S = HUB_SPACE;

/** Rotación Y de cada muro para que su cara interior mire al centro del patio. */
const WALL_ROTATION: readonly number[] = [Math.PI, Math.PI / 2, 0, -Math.PI / 2] as const;

function createWallGeometries() {
  const outerHalf = S.half + S.wallThickness;
  const half = S.portal.halfWidth;
  const spring = S.portal.springY;
  const sideWidth = outerHalf - half;

  const side = new THREE.BoxGeometry(sideWidth, S.height, S.wallThickness);

  // Dintel con intradós de medio punto: región por encima del arco hasta el techo.
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-half, spring);
  spandrelShape.lineTo(-half, S.height);
  spandrelShape.lineTo(half, S.height);
  spandrelShape.lineTo(half, spring);
  spandrelShape.absarc(0, spring, half, 0, Math.PI, false);
  spandrelShape.closePath();
  const spandrel = new THREE.ExtrudeGeometry(spandrelShape, {
    depth: S.wallThickness,
    bevelEnabled: false,
    curveSegments: S.portal.archSegments,
  });
  spandrel.computeVertexNormals();

  return { outerHalf, half, spring, sideWidth, side, spandrel };
}

/** Un muro completo con su hueco de arco, zócalo lapislázuli, ménsulas y umbral. */
function Wall({
  heading,
  geometries,
  materials,
  interactive,
  onSelectSlot,
}: {
  readonly heading: number;
  readonly geometries: ReturnType<typeof createWallGeometries>;
  readonly materials: HubRoomMaterials;
  readonly interactive: boolean;
  readonly onSelectSlot: (slot: DoorSlot) => void;
}) {
  const { outerHalf, half, spring, sideWidth, side, spandrel } = geometries;
  const sideX = half + sideWidth / 2;
  const dado = S.corridor.dadoHeight;
  const dadoLength = sideWidth - 0.78;
  const dadoX = half + 0.78 + dadoLength / 2;
  const keystone = S.portal.keystoneSize;

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "";
    onSelectSlot(heading as DoorSlot);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "";
  };

  return (
    <group position={[0, 0, 0]} rotation={[0, WALL_ROTATION[heading], 0]}>
      <group position={[0, 0, S.half]}>
        {/* Paneles laterales macizos (dejan libre el hueco central). */}
        <mesh geometry={side} material={materials.ivory} position={[-sideX, S.height / 2, S.wallThickness / 2]} castShadow receiveShadow />
        <mesh geometry={side} material={materials.ivory} position={[sideX, S.height / 2, S.wallThickness / 2]} castShadow receiveShadow />
        {/* Dintel con arco de medio punto real. */}
        <mesh geometry={spandrel} material={materials.ivory} castShadow receiveShadow />

        {/* Zócalo de piedra lapislázuli con filete y montantes de bronce. */}
        {[-1, 1].map((sign) => (
          <group key={sign}>
            <mesh
              position={[sign * dadoX, dado / 2, -0.035]}
              material={materials.lapis}
              receiveShadow
            >
              <boxGeometry args={[dadoLength, dado, 0.07]} />
            </mesh>
            <mesh position={[sign * dadoX, dado + 0.035, -0.055]} material={materials.bronze}>
              <boxGeometry args={[dadoLength + 0.04, 0.07, 0.11]} />
            </mesh>
            <mesh position={[sign * (half + 0.78), dado / 2, -0.05]} material={materials.bronze}>
              <boxGeometry args={[0.07, dado, 0.1]} />
            </mesh>
            <mesh position={[sign * (half + 0.78 + dadoLength), dado / 2, -0.05]} material={materials.bronze}>
              <boxGeometry args={[0.07, dado, 0.1]} />
            </mesh>
          </group>
        ))}

        {/* Clave y medallón de bronce en la cúspide del arco. */}
        <mesh position={[0, S.portal.apexY + keystone[1] * 0.42, -0.06]} material={materials.ivoryTrim} castShadow>
          <boxGeometry args={[keystone[0], keystone[1], keystone[2]]} />
        </mesh>
        <mesh position={[0, S.portal.apexY + keystone[1] * 0.42, -0.16]} rotation={[0, Math.PI, 0]} material={materials.bronze}>
          <circleGeometry args={[0.14, 24]} />
        </mesh>

        {/* Umbral de bronce entre el patio y el pasaje. */}
        <mesh position={[0, 0.012, S.wallThickness / 2]} material={materials.bronze} receiveShadow>
          <boxGeometry args={[half * 2, 0.024, S.wallThickness + 0.16]} />
        </mesh>

        {/* Zona pulsable que ocupa el hueco del arco (solo en el patio). */}
        {interactive ? (
          <mesh
            position={[0, S.portal.apexY * 0.5, -0.2]}
            onClick={handleClick}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
          >
            <planeGeometry args={[half * 2 - 0.08, S.portal.apexY - 0.08]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Columna de mármol crema con capitel y anillos de bronce                     */
/* -------------------------------------------------------------------------- */

function Column({
  position,
  materials,
  geometries,
}: {
  readonly position: readonly [number, number, number];
  readonly materials: HubRoomMaterials;
  readonly geometries: {
    readonly plinth: THREE.BoxGeometry;
    readonly torusBase: THREE.TorusGeometry;
    readonly shaft: THREE.CylinderGeometry;
    readonly ring: THREE.TorusGeometry;
    readonly echinus: THREE.CylinderGeometry;
    readonly abacus: THREE.BoxGeometry;
    readonly volute: THREE.CylinderGeometry;
  };
}) {
  const c = S.column;
  const shaftHeight = c.capitalBottom - c.baseHeight;
  const shaftY = c.baseHeight + shaftHeight / 2;
  const echinusHeight = 0.34;
  const abacusHeight = 0.2;
  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh geometry={geometries.plinth} material={materials.ivoryTrim} position={[0, 0.17, 0]} castShadow receiveShadow />
      <mesh geometry={geometries.torusBase} material={materials.ivoryTrim} position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
      <mesh geometry={geometries.shaft} material={materials.ivoryTrim} position={[0, shaftY, 0]} castShadow receiveShadow />
      {[0.52, 3.85, 7.08].map((y) => (
        <mesh key={y} geometry={geometries.ring} material={materials.bronze} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {/* Estrías verticales de bronce envejecido: cuatro por columna. */}
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((angle) => (
        <mesh
          key={angle}
          material={materials.bronzePatina}
          position={[Math.sin(angle) * 0.315, shaftY, Math.cos(angle) * 0.315]}
          rotation={[0, angle, 0]}
        >
          <boxGeometry args={[0.028, shaftHeight - 0.5, 0.028]} />
        </mesh>
      ))}
      <mesh
        geometry={geometries.echinus}
        material={materials.ivoryTrim}
        position={[0, c.capitalBottom + echinusHeight / 2, 0]}
        castShadow
      />
      <mesh
        geometry={geometries.abacus}
        material={materials.ivoryTrim}
        position={[0, c.capitalBottom + echinusHeight + abacusHeight / 2, 0]}
        castShadow
        receiveShadow
      />
      {[-1, 1].map((sign) => (
        <mesh
          key={sign}
          geometry={geometries.volute}
          material={materials.bronze}
          position={[sign * 0.42, c.capitalBottom + echinusHeight + 0.02, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Lucernario de vidrio turquesa                                               */
/* -------------------------------------------------------------------------- */

function Skylight({ materials }: { readonly materials: HubRoomMaterials }) {
  const halfSky = S.skylightHalf;
  const yGlass = S.height + 0.14;
  const yBars = S.height + 0.06;
  const cells = [-1.55, 0, 1.55];
  return (
    <group>
      {/* Vidrio continuo del lucernario. */}
      <mesh position={[0, yGlass, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.skylight}>
        <planeGeometry args={[halfSky * 2, halfSky * 2]} />
      </mesh>
      {/* Marco perimetral de piedra con filete interior de bronce. */}
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh position={[0, yBars, sign * (halfSky + 0.13)]} material={materials.ivoryTrim}>
            <boxGeometry args={[halfSky * 2 + 0.52, 0.26, 0.26]} />
          </mesh>
          <mesh position={[sign * (halfSky + 0.13), yBars, 0]} material={materials.ivoryTrim}>
            <boxGeometry args={[0.26, 0.26, halfSky * 2]} />
          </mesh>
          <mesh position={[0, yBars - 0.11, sign * (halfSky - 0.02)]} material={materials.bronze}>
            <boxGeometry args={[halfSky * 2 - 0.04, 0.05, 0.07]} />
          </mesh>
          <mesh position={[sign * (halfSky - 0.02), yBars - 0.11, 0]} material={materials.bronze}>
            <boxGeometry args={[0.07, 0.05, halfSky * 2 - 0.04]} />
          </mesh>
        </group>
      ))}
      {/* Celosía estructural: 4 x 4 vidrios. */}
      {cells.map((offset) => (
        <group key={offset}>
          <mesh position={[offset, yBars, 0]} material={materials.skylightFrame}>
            <boxGeometry args={[0.12, 0.14, halfSky * 2]} />
          </mesh>
          <mesh position={[0, yBars, offset]} material={materials.skylightFrame}>
            <boxGeometry args={[halfSky * 2, 0.14, 0.12]} />
          </mesh>
        </group>
      ))}
      {/* Tapas superiores del techo alrededor del hueco. */}
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh position={[0, S.height + 0.125, sign * ((S.half + halfSky) / 2)]} material={materials.ceiling} receiveShadow>
            <boxGeometry args={[S.half * 2, 0.25, S.half - halfSky]} />
          </mesh>
          <mesh position={[sign * ((S.half + halfSky) / 2), S.height + 0.125, 0]} material={materials.ceiling} receiveShadow>
            <boxGeometry args={[S.half - halfSky, 0.25, halfSky * 2]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Farolillos suspendidos                                                      */
/* -------------------------------------------------------------------------- */

const LANTERNS: readonly { readonly angle: number; readonly radius: number; readonly y: number }[] = [
  { angle: 0, radius: 3.7, y: 6.35 },
  { angle: Math.PI / 4, radius: 3.55, y: 5.75 },
  { angle: Math.PI / 2, radius: 3.7, y: 6.2 },
  { angle: (Math.PI * 3) / 4, radius: 3.55, y: 5.95 },
  { angle: Math.PI, radius: 3.7, y: 6.35 },
  { angle: (Math.PI * 5) / 4, radius: 3.55, y: 5.8 },
  { angle: (Math.PI * 3) / 2, radius: 3.7, y: 6.2 },
  { angle: (Math.PI * 7) / 4, radius: 3.55, y: 5.9 },
] as const;

function Lanterns({ materials }: { readonly materials: HubRoomMaterials }) {
  return (
    <group>
      {LANTERNS.map((lantern, index) => {
        const x = Math.sin(lantern.angle) * lantern.radius;
        const z = Math.cos(lantern.angle) * lantern.radius;
        const rodLength = S.height - lantern.y - 0.42;
        return (
          <group key={index} position={[x, lantern.y, z]}>
            <mesh position={[0, 0.42 + rodLength / 2, 0]} material={materials.bronze}>
              <cylinderGeometry args={[0.018, 0.018, rodLength, 6]} />
            </mesh>
            <mesh position={[0, 0.38, 0]} material={materials.bronze}>
              <cylinderGeometry args={[0.1, 0.24, 0.14, 12]} />
            </mesh>
            <mesh position={[0, -0.38, 0]} material={materials.bronze}>
              <cylinderGeometry args={[0.2, 0.08, 0.1, 12]} />
            </mesh>
            <mesh position={[0, -0.5, 0]} material={materials.bronze}>
              <sphereGeometry args={[0.055, 10, 8]} />
            </mesh>
            {/* Cuerpo de luz cálida y funda de vidrio turquesa. */}
            <mesh position={[0, -0.03, 0]} scale={[0.25, 0.36, 0.25]} material={materials.lanternGlow}>
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
            <mesh position={[0, 0, 0]} scale={[0.37, 0.48, 0.37]} material={materials.lanternGlass} renderOrder={2}>
              <sphereGeometry args={[1, 18, 12]} />
            </mesh>
            <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.bronze}>
              <torusGeometry args={[0.37, 0.03, 8, 24]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Bancos y jardineras                                                         */
/* -------------------------------------------------------------------------- */

const CORNER_ANGLES = [Math.PI / 4, (Math.PI * 3) / 4, (Math.PI * 5) / 4, (Math.PI * 7) / 4] as const;

function Benches({ materials }: { readonly materials: HubRoomMaterials }) {
  const radius = 3.45;
  return (
    <group>
      {CORNER_ANGLES.map((angle) => (
        <group key={angle} position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]} rotation={[0, angle, 0]}>
          {/* Asiento de piedra clara, cojín azul petróleo y patas de bronce. */}
          <mesh position={[0, 0.47, 0]} material={materials.ivoryTrim} castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.11, 0.58]} />
          </mesh>
          <mesh position={[0, 0.56, 0]} material={materials.cushion} castShadow receiveShadow>
            <boxGeometry args={[1.72, 0.075, 0.47]} />
          </mesh>
          {[-0.72, 0.72].map((x) => (
            <mesh key={x} position={[x, 0.21, 0]} material={materials.bronze} castShadow>
              <boxGeometry args={[0.07, 0.42, 0.46]} />
            </mesh>
          ))}
          <mesh position={[0, 0.075, 0]} material={materials.bronzePatina}>
            <boxGeometry args={[1.5, 0.05, 0.07]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function createLeafGeometry(): THREE.ShapeGeometry {
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(0.16, 0.18, 0.2, 0.52, 0, 0.95);
  leaf.bezierCurveTo(-0.2, 0.52, -0.16, 0.18, 0, 0);
  return new THREE.ShapeGeometry(leaf, 10);
}

function Plants({ materials }: { readonly materials: HubRoomMaterials }) {
  const leafGeometry = useMemo(() => createLeafGeometry(), []);
  const plants = useMemo(
    () =>
      CORNER_ANGLES.map((angle, plantIndex) => {
        const radius = 4.45;
        const leaves = Array.from({ length: 11 }, (_, leafIndex) => {
          const golden = leafIndex * 2.39996;
          return {
            yaw: golden + plantIndex * 0.7,
            tilt: 0.32 + ((leafIndex * 7 + plantIndex * 3) % 5) * 0.1,
            scale: 0.85 + ((leafIndex * 5 + plantIndex) % 4) * 0.12,
            height: 0.95 + ((leafIndex * 3) % 5) * 0.13,
            radial: 0.06 + (leafIndex % 3) * 0.035,
          };
        });
        return {
          angle,
          position: [Math.sin(angle) * radius, 0, Math.cos(angle) * radius] as [number, number, number],
          leaves,
        };
      }),
    [],
  );

  return (
    <group>
      {plants.map((plant, plantIndex) => (
        <group key={plantIndex} position={plant.position}>
          {/* Maceta de gres crema con tierra y tres tallos. */}
          <mesh position={[0, 0.31, 0]} material={materials.pot} castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.26, 0.62, 18]} />
          </mesh>
          <mesh position={[0, 0.63, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.pot}>
            <torusGeometry args={[0.35, 0.04, 8, 24]} />
          </mesh>
          <mesh position={[0, 0.615, 0]} material={materials.plantStem}>
            <cylinderGeometry args={[0.31, 0.31, 0.04, 16]} />
          </mesh>
          {[0, 1, 2].map((stem) => {
            const a = stem * 2.094 + plantIndex * 0.5;
            const top = 1.15 + stem * 0.22;
            return (
              <mesh
                key={stem}
                position={[Math.sin(a) * 0.08, 0.62 + (top - 0.62) / 2, Math.cos(a) * 0.08]}
                rotation={[Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16]}
                material={materials.plantStem}
              >
                <cylinderGeometry args={[0.022, 0.036, top - 0.62, 6]} />
              </mesh>
            );
          })}
          {plant.leaves.map((leaf, leafIndex) => (
            <group key={leafIndex} position={[0, leaf.height, 0]} rotation={[0, leaf.yaw, 0]}>
              <mesh
                geometry={leafGeometry}
                material={materials.plantLeaf}
                position={[0, 0, leaf.radial]}
                rotation={[leaf.tilt, 0, 0]}
                scale={[leaf.scale, leaf.scale, leaf.scale]}
                castShadow
              />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Suelo, entablamento y composición completa                                  */
/* -------------------------------------------------------------------------- */

function FloorAndInlay({ materials }: { readonly materials: HubRoomMaterials }) {
  const outerHalf = S.half + S.wallThickness;
  const starAngles = useMemo(() => Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4), []);
  return (
    <group>
      <mesh position={[0, -0.15, 0]} material={materials.floor} receiveShadow>
        <boxGeometry args={[outerHalf * 2, 0.3, outerHalf * 2]} />
      </mesh>
      {/* Orla lapislázuli perimetral y filete de bronce. */}
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh position={[0, 0.006, sign * (S.half - 0.22)]} material={materials.lapisDark} receiveShadow>
            <boxGeometry args={[S.half * 2 - 0.9, 0.012, 0.34]} />
          </mesh>
          <mesh position={[0, 0.009, sign * (S.half - 0.41)]} material={materials.bronze}>
            <boxGeometry args={[S.half * 2 - 0.9, 0.01, 0.035]} />
          </mesh>
          <mesh position={[sign * (S.half - 0.22), 0.006, 0]} material={materials.lapisDark} receiveShadow>
            <boxGeometry args={[0.34, 0.012, S.half * 2 - 0.9]} />
          </mesh>
          <mesh position={[sign * (S.half - 0.41), 0.009, 0]} material={materials.bronze}>
            <boxGeometry args={[0.035, 0.01, S.half * 2 - 0.9]} />
          </mesh>
        </group>
      ))}
      {/* Rosa de los vientos: anillo lapislázuli, estrella de bronce y disco central. */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.lapisDark} receiveShadow>
        <ringGeometry args={[1.42, 1.86, 64]} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.lapis} receiveShadow>
        <ringGeometry args={[1.86, 2.02, 64]} />
      </mesh>
      <mesh position={[0, 0.014, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.bronze}>
        <torusGeometry args={[2.04, 0.032, 8, 72]} />
      </mesh>
      {starAngles.map((angle, index) => {
        const cardinal = index % 2 === 0;
        const length = cardinal ? 1.28 : 0.92;
        const offset = cardinal ? 0.86 : 0.68;
        return (
          <mesh
            key={angle}
            position={[Math.sin(angle) * offset, 0.014, Math.cos(angle) * offset]}
            rotation={[0, angle, 0]}
            material={materials.bronze}
          >
            <boxGeometry args={[cardinal ? 0.085 : 0.055, 0.014, length]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.018, 0]} material={materials.bronze}>
        <cylinderGeometry args={[0.2, 0.24, 0.036, 24]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} material={materials.lapis}>
        <sphereGeometry args={[0.11, 16, 10]} />
      </mesh>
      {/* Charco de luz cálida bajo el lucernario. */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.lightPool} renderOrder={1}>
        <planeGeometry args={[10.5, 10.5]} />
      </mesh>
    </group>
  );
}

function Entablature({ materials }: { readonly materials: HubRoomMaterials }) {
  const beamDepth = 0.36;
  const beamHeight = S.entablature.top - S.entablature.bottom;
  const y = (S.entablature.top + S.entablature.bottom) / 2;
  const inset = S.half - beamDepth / 2;
  const outer = S.half + S.wallThickness;
  return (
    <group>
      {[-1, 1].map((sign) => (
        <group key={sign}>
          <mesh position={[0, y, sign * inset]} material={materials.ivoryTrim} castShadow receiveShadow>
            <boxGeometry args={[outer * 2, beamHeight, beamDepth]} />
          </mesh>
          <mesh position={[sign * inset, y, 0]} material={materials.ivoryTrim} castShadow receiveShadow>
            <boxGeometry args={[beamDepth, beamHeight, outer * 2]} />
          </mesh>
          {/* Filetes de bronce bajo el entablamento. */}
          <mesh position={[0, S.entablature.bottom - 0.03, sign * (inset - beamDepth / 2 - 0.02)]} material={materials.bronze}>
            <boxGeometry args={[S.half * 2, 0.06, 0.05]} />
          </mesh>
          <mesh position={[sign * (inset - beamDepth / 2 - 0.02), S.entablature.bottom - 0.03, 0]} material={materials.bronze}>
            <boxGeometry args={[0.05, 0.06, S.half * 2]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function RoomArchitecture({
  materials,
  interactive,
  onSelectSlot,
}: {
  readonly materials: HubRoomMaterials;
  readonly interactive: boolean;
  readonly onSelectSlot: (slot: DoorSlot) => void;
}) {
  const wallGeometries = useMemo(() => createWallGeometries(), []);
  const columnGeometries = useMemo(() => {
    const c = S.column;
    return {
      plinth: new THREE.BoxGeometry(0.96, 0.34, 0.96),
      torusBase: new THREE.TorusGeometry(0.42, 0.07, 10, 28),
      shaft: new THREE.CylinderGeometry(c.radius - 0.05, c.radius, c.capitalBottom - c.baseHeight, 24),
      ring: new THREE.TorusGeometry(c.radius - 0.03, 0.042, 8, 28),
      echinus: new THREE.CylinderGeometry(0.52, 0.4, 0.34, 24),
      abacus: new THREE.BoxGeometry(1.04, 0.2, 1.04),
      volute: new THREE.CylinderGeometry(0.12, 0.12, 0.94, 12),
    };
  }, []);

  const columns = useMemo(() => {
    const c = S.column;
    const corner = S.half - c.cornerInset;
    const list: [number, number, number][] = [
      [-corner, 0, -corner],
      [corner, 0, -corner],
      [corner, 0, corner],
      [-corner, 0, corner],
    ];
    for (const info of HEADINGS) {
      for (const lateral of [-(S.portal.halfWidth + c.portalOffset), S.portal.halfWidth + c.portalOffset]) {
        const along = S.half - c.portalInset;
        list.push([
          info.direction[0] * along + info.right[0] * lateral,
          0,
          info.direction[2] * along + info.right[2] * lateral,
        ]);
      }
    }
    return list;
  }, []);

  return (
    <group>
      <FloorAndInlay materials={materials} />
      <Skylight materials={materials} />
      {HEADINGS.map((info) => (
        <Wall
          key={info.heading}
          heading={info.heading}
          geometries={wallGeometries}
          materials={materials}
          interactive={interactive}
          onSelectSlot={onSelectSlot}
        />
      ))}
      <Entablature materials={materials} />
      {columns.map((position, index) => (
        <Column key={index} position={position} materials={materials} geometries={columnGeometries} />
      ))}
      <Lanterns materials={materials} />
      <Benches materials={materials} />
      <Plants materials={materials} />
    </group>
  );
}
