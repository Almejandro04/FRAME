"use client";

import type { CSSProperties } from "react";
import type { DoorSlot, Heading } from "@/data/hubSpace";
import { buildFallbackState, type FallbackDoor, type HubPhase } from "@/data/hubState";
import type { HubDoor } from "@/data/hubThemes";
import { staticBayRect } from "@/data/hubBays";
import styles from "./HubFallback.module.css";

interface HubFallbackProps {
  readonly phase: HubPhase;
  readonly heading: Heading;
  readonly station: number;
  readonly doors: readonly HubDoor[];
  readonly activeSlot: DoorSlot | null;
  readonly onSelectSlot: (slot: DoorSlot) => void;
}

/* -------------------------------------------------------------------------- */
/* Patio en perspectiva (SVG)                                                  */
/* -------------------------------------------------------------------------- */

function RoomSvg({ door }: { readonly door: FallbackDoor }) {
  const p = door.palette;
  return (
    <svg className={styles.roomSvg} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <linearGradient id="fb-ceiling" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe4d2" />
          <stop offset="1" stopColor="#f7f0e3" />
        </linearGradient>
        <linearGradient id="fb-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3d6c1" />
          <stop offset="0.55" stopColor="#ede3d1" />
          <stop offset="1" stopColor="#d8c7ae" />
        </linearGradient>
        <linearGradient id="fb-wall-left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e6dac6" />
          <stop offset="1" stopColor="#f1e8d8" />
        </linearGradient>
        <linearGradient id="fb-wall-right" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#dccfba" />
          <stop offset="1" stopColor="#efe5d4" />
        </linearGradient>
        <linearGradient id="fb-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9f7f4" />
          <stop offset="0.45" stopColor="#58b6d2" />
          <stop offset="1" stopColor="#1d5d8a" />
        </linearGradient>
        <linearGradient id="fb-portal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.horizon[0]} />
          <stop offset="0.55" stopColor={p.horizon[1]} />
          <stop offset="1" stopColor={p.horizon[2]} />
        </linearGradient>
        <radialGradient id="fb-pool" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff0cf" stopOpacity="0.72" />
          <stop offset="1" stopColor="#fff0cf" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fb-vista" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#fffaf0" stopOpacity="0.95" />
          <stop offset="0.5" stopColor={p.glow} stopOpacity="0.55" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fb-lapis" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#33598a" />
          <stop offset="1" stopColor="#1d3760" />
        </linearGradient>
      </defs>

      <rect width="1200" height="800" fill="#e9dfce" />
      {/* Techo, suelo y muros laterales en fuga. */}
      <polygon points="0,0 1200,0 760,250 440,250" fill="url(#fb-ceiling)" />
      <polygon points="0,800 440,560 760,560 1200,800" fill="url(#fb-floor)" />
      <polygon points="0,0 440,250 440,560 0,800" fill="url(#fb-wall-left)" />
      <polygon points="1200,0 760,250 760,560 1200,800" fill="url(#fb-wall-right)" />

      {/* Zócalos lapislázuli en fuga. */}
      <polygon points="0,640 440,548 440,560 0,800" fill="url(#fb-lapis)" opacity="0.92" />
      <polygon points="1200,640 760,548 760,560 1200,800" fill="url(#fb-lapis)" opacity="0.92" />

      {/* Lucernario central de vidrio turquesa. */}
      <polygon points="486,58 714,58 668,190 532,190" fill="url(#fb-sky)" stroke="#f4ecdc" strokeWidth="7" />
      <g stroke="#e7dcc8" strokeWidth="4" opacity="0.92">
        <line x1="548" y1="58" x2="574" y2="190" />
        <line x1="600" y1="58" x2="600" y2="190" />
        <line x1="652" y1="58" x2="626" y2="190" />
        <line x1="500" y1="102" x2="700" y2="102" />
        <line x1="518" y1="148" x2="682" y2="148" />
      </g>
      <ellipse cx="600" cy="470" rx="300" ry="120" fill="url(#fb-pool)" />

      {/* Rosa de los vientos en el suelo. */}
      <ellipse cx="600" cy="652" rx="150" ry="42" fill="none" stroke="#27456f" strokeWidth="10" opacity="0.85" />
      <ellipse cx="600" cy="652" rx="112" ry="30" fill="none" stroke="#b08a52" strokeWidth="5" opacity="0.9" />
      <g stroke="#b08a52" strokeWidth="5" opacity="0.9">
        <line x1="600" y1="612" x2="600" y2="692" />
        <line x1="500" y1="652" x2="700" y2="652" />
        <line x1="530" y1="632" x2="670" y2="672" />
        <line x1="670" y1="632" x2="530" y2="672" />
      </g>

      {/* Columnas laterales de mármol crema. */}
      {[95, 250, 950, 1105].map((x, index) => {
        const top = index === 0 || index === 3 ? -20 : 96;
        const bottom = index === 0 || index === 3 ? 840 : 700;
        const width = index === 0 || index === 3 ? 64 : 46;
        return (
          <g key={x}>
            <rect x={x - width / 2} y={top} width={width} height={bottom - top} fill="#f6efe1" />
            <rect x={x - width / 2} y={top} width={width * 0.35} height={bottom - top} fill="#fffaf0" opacity="0.6" />
            <rect x={x - width / 2 - 8} y={top + 70} width={width + 16} height="18" fill="#b08a52" />
            <rect x={x - width / 2 - 10} y={bottom - 150} width={width + 20} height="24" fill="#b08a52" />
          </g>
        );
      })}

      {/* Farolillos suspendidos. */}
      {[["460", "120", "22"], ["742", "112", "24"], ["360", "150", "15"], ["846", "146", "16"], ["600", "128", "13"]].map(
        ([cx, cy, r], index) => (
          <g key={index}>
            <line x1={cx} y1="0" x2={cx} y2={Number(cy) - Number(r) - 6} stroke="#a57d45" strokeWidth="2" />
            <circle cx={cx} cy={cy} r={Number(r) + 6} fill="#8fd6dc" opacity="0.32" />
            <circle cx={cx} cy={cy} r={r} fill="#ffe6b8" />
          </g>
        ),
      )}

      {/* Bancos y plantas discretos en las esquinas. */}
      <g opacity="0.9">
        <rect x="120" y="590" width="120" height="16" rx="4" fill="#f4ecdc" />
        <rect x="128" y="580" width="104" height="12" rx="4" fill="#3f6f7e" />
        <rect x="960" y="590" width="120" height="16" rx="4" fill="#f4ecdc" />
        <rect x="968" y="580" width="104" height="12" rx="4" fill="#3f6f7e" />
        {[190, 1010].map((x) => (
          <g key={x}>
            <path d={`M ${x - 16} 590 L ${x - 12} 544 L ${x + 12} 544 L ${x + 16} 590 Z`} fill="#d9c6ae" />
            <path d={`M ${x} 544 C ${x - 40} 500 ${x - 18} 462 ${x - 2} 540 Z`} fill="#6a9169" />
            <path d={`M ${x} 544 C ${x + 42} 496 ${x + 20} 456 ${x + 4} 540 Z`} fill="#56805c" />
            <path d={`M ${x} 544 C ${x - 6} 494 ${x + 10} 470 ${x + 2} 542 Z`} fill="#7ba173" />
          </g>
        ))}
      </g>

      {/* Arco central: el pasaje al que se mira. */}
      <g>
        <path
          d="M 492 560 V 356 A 108 108 0 0 1 708 356 V 560 Z"
          fill="#f5edde"
          stroke="#c9b693"
          strokeWidth="10"
        />
        <path d="M 520 560 V 362 A 80 80 0 0 1 680 362 V 560 Z" fill={p.wall} />
        <path d="M 536 560 V 366 A 64 64 0 0 1 664 366 V 560 Z" fill="url(#fb-portal)" />
        {/* Suelo y techo del pasaje en fuga. */}
        <polygon points="536,560 556,520 644,520 664,560" fill={p.floor} />
        <polygon points="548,430 652,430 644,470 556,470" fill={p.glow} opacity="0.5" />
        <circle cx="600" cy="398" r="20" fill={p.glow} opacity="0.95" />
        <circle cx="600" cy="398" r="36" fill="url(#fb-vista)" />
        {/* Nervadura y clave. */}
        <path d="M 508 560 V 360 A 92 92 0 0 1 692 360 V 560" fill="none" stroke={p.trim} strokeWidth="9" />
        <rect x="590" y="248" width="20" height="34" rx="3" fill="#a57d45" />
      </g>

      {/* Puertas laterales insinuadas en los muros. */}
      <path d="M 48 640 V 420 A 30 30 0 0 1 108 420 V 640 Z" fill="#2b466f" opacity="0.28" />
      <path d="M 1152 640 V 420 A 30 30 0 0 0 1092 420 V 640 Z" fill="#2b466f" opacity="0.24" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Techo inicial de la intro estática                                          */
/* -------------------------------------------------------------------------- */

function CeilingIntroSvg() {
  return (
    <svg className={styles.ceilingSvg} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" role="presentation">
      <defs>
        <radialGradient id="fb-intro-bg" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0" stopColor="#8fd3dd" />
          <stop offset="0.45" stopColor="#3f8fb3" />
          <stop offset="1" stopColor="#1c4a70" />
        </radialGradient>
        <radialGradient id="fb-intro-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff8ea" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#ffe6bb" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffe6bb" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#fb-intro-bg)" />
      <g stroke="#f2e8d6" strokeWidth="14" opacity="0.9">
        <rect x="300" y="110" width="600" height="580" fill="none" strokeWidth="26" />
        <line x1="500" y1="110" x2="500" y2="690" strokeWidth="9" />
        <line x1="700" y1="110" x2="700" y2="690" strokeWidth="9" />
        <line x1="300" y1="303" x2="900" y2="303" strokeWidth="9" />
        <line x1="300" y1="496" x2="900" y2="496" strokeWidth="9" />
      </g>
      <circle cx="600" cy="400" r="300" fill="url(#fb-intro-halo)" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Pasaje estático con las obras reales                                        */
/* -------------------------------------------------------------------------- */

function CorridorSvg({ door, works }: { readonly door: FallbackDoor; readonly works: readonly FallbackDoor["works"][number][] }) {
  const p = door.palette;
  const ribs = [0.2, 0.36, 0.52, 0.68, 0.84, 0.91, 0.95];

  return (
    <svg className={styles.corridorSvg} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" role="presentation">
      <defs>
        <linearGradient id="fc-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.wall} />
          <stop offset="1" stopColor={p.haze} />
        </linearGradient>
        <linearGradient id="fc-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.floor} />
          <stop offset="1" stopColor={p.haze} />
        </linearGradient>
        <linearGradient id="fc-vista" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.horizon[0]} />
          <stop offset="0.55" stopColor={p.horizon[1]} />
          <stop offset="1" stopColor={p.horizon[2]} />
        </linearGradient>
        <radialGradient id="fc-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.glow} stopOpacity="0.85" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="800" fill={p.haze} />
      {/* Perspectiva de un punto: pared del fondo en el centro. */}
      <polygon points="0,0 1200,0 790,150 410,150" fill={p.ceiling} />
      <polygon points="0,800 1200,800 790,620 410,620" fill="url(#fc-floor)" />
      <polygon points="0,0 410,150 410,620 0,800" fill="url(#fc-wall)" />
      <polygon points="1200,0 790,150 790,620 1200,800" fill="url(#fc-wall)" />
      {/* Perspective continuation fades into a soft vanishing point instead of a stopping wall. */}
      <rect x="410" y="150" width="380" height="470" fill={p.haze} />
      <polygon points="410,150 790,150 600,390" fill={p.ceiling} opacity=".25"/>
      <polygon points="410,620 790,620 600,390" fill={p.floor} opacity=".32"/>
      <g fill="none" stroke={p.trim}>
        {[1,.76,.55,.38,.25,.16,.10,.06].map((k,i)=><rect key={i} x={600-190*k} y={390-240*k} width={380*k} height={470*k} strokeWidth={Math.max(.6,4*k)} opacity={k*.65}/>)}
      </g>
      {/* Zócalos y pasamanos. */}
      <polygon points="0,660 410,592 410,620 0,800" fill={p.wallAccent} opacity="0.9" />
      <polygon points="1200,660 790,592 790,620 1200,800" fill={p.wallAccent} opacity="0.9" />
      <polygon points="0,646 410,588 410,596 0,664" fill={p.frameGold} opacity="0.9" />
      <polygon points="1200,646 790,588 790,596 1200,664" fill={p.frameGold} opacity="0.9" />
      {/* Franja de luz en el techo y pasillo central. */}
      <polygon points="572,0 628,0 618,150 582,150" fill={p.glow} />
      <polygon points="560,800 640,800 618,620 582,620" fill={p.wallAccent} opacity="0.82" />
      <line x1="566" y1="800" x2="584" y2="620" stroke={p.frameGold} strokeWidth="4" />
      <line x1="634" y1="800" x2="616" y2="620" stroke={p.frameGold} strokeWidth="4" />
      {/* Nervaduras rítmicas. */}
      {ribs.map((depth, index) => {
        const inner = 1 - depth;
        const left = 410 * inner;
        const right = 1200 - 410 * inner;
        const top = 150 * inner;
        const bottom = 800 - 180 * inner;
        const width = Math.max(6, 46 * inner);
        const arch = (410 - left) / 2;
        return (
          <g key={depth} opacity={0.9}>
            <rect x={left} y={top} width={width} height={bottom - top} fill={p.trim} />
            <rect x={right - width} y={top} width={width} height={bottom - top} fill={p.trim} />
            <path
              d={`M ${left} ${bottom - arch} L ${left} ${top + arch * 0.4} Q ${left} ${top} ${(left + right) / 2} ${top} Q ${right} ${top} ${right} ${top + arch * 0.4} L ${right} ${bottom - arch}`}
              fill="none"
              stroke={index % 2 === 0 ? p.trim : p.frameGold}
              strokeWidth={Math.max(4, 36 * inner)}
              opacity="0.85"
            />
          </g>
        );
      })}
      {door.atmosphere === "poolrooms" && <g aria-hidden="true">
        {Array.from({length:12},(_,i)=><line key={`tile-${i}`} x1={i*100} y1="0" x2={410+i*31.6} y2="150" stroke="#aa8b9e" strokeWidth="1.1" opacity=".5"/>)}
        {[0,1,2,3,4,5].map(i=><line key={`horizontal-${i}`} x1={i*69} x2={1200-i*69} y1={i*25} y2={i*25} stroke="#aa8b9e" opacity=".48"/>)}
        <polygon points="0,800 300,800 480,620 410,620" fill="#74d5d4" opacity=".82"/>
        <polygon points="1200,800 900,800 720,620 790,620" fill="#74d5d4" opacity=".82"/>
        {[0,1,2,3].map(i=><g key={`ripple-${i}`} stroke="#e6ffff" opacity=".6" fill="none"><path d={`M ${20+i*24} ${780-i*31} Q ${120+i*54} ${766-i*31} ${250+i*37} ${780-i*31}`}/><path d={`M ${1180-i*24} ${780-i*31} Q ${1080-i*54} ${766-i*31} ${950-i*37} ${780-i*31}`}/></g>)}
      </g>}
      {door.atmosphere === "blue-garden" && <g aria-hidden="true">
        <polygon points="0,740 410,607 410,620 0,800" fill="#3c8e75"/>
        <polygon points="1200,740 790,607 790,620 1200,800" fill="#3c8e75"/>
        {[0,1,2,3,4].map(i=><g key={`foliage-${i}`} fill={i%2===0?"#a4e8d0":"#5ba89f"}><ellipse cx={40+i*83} cy={741-i*25} rx={18-i*2} ry={38-i*5}/><ellipse cx={1160-i*83} cy={741-i*25} rx={18-i*2} ry={38-i*5}/></g>)}
        <rect x="367" y="201" width="36" height="320" rx="2" fill="#a9f8ff" opacity=".8"/>
        <rect x="797" y="201" width="36" height="320" rx="2" fill="#a9f8ff" opacity=".8"/>
      </g>}
      {(door.atmosphere==="golden-field"||door.atmosphere==="violet-field") && <g aria-hidden="true">
        <polygon points="0,800 320,800 480,620 410,620" fill={door.atmosphere==="violet-field"?"#675692":"#b2a45e"}/>
        <polygon points="1200,800 880,800 720,620 790,620" fill={door.atmosphere==="violet-field"?"#675692":"#b2a45e"}/>
        {[0,1,2,3,4,5,6].map(i=><g key={i} opacity={1-i*.1}>
          <path d={`M ${50+i*50} ${565-i*12} v ${-260+i*25} q 25 -50 50 0 v ${260-i*25}z`} fill={p.glow} stroke={p.trim} strokeWidth="6"/>
          <path d={`M ${1150-i*50} ${565-i*12} v ${-260+i*25} q -25 -50 -50 0 v ${260-i*25}z`} fill={p.glow} stroke={p.trim} strokeWidth="6"/>
          <g fill={door.atmosphere==="violet-field"?"#e7ccff":"#fff0b1"}>
            <ellipse cx={28+i*52} cy={755-i*18} rx={10-i} ry={19-i*2}/><ellipse cx={1172-i*52} cy={755-i*18} rx={10-i} ry={19-i*2}/>
          </g>
        </g>)}
      </g>}
      {door.atmosphere==="prism-night" && <g aria-hidden="true">
        {["#9ce5f0","#ceadf0","#f4b4d1","#aec2f6","#a2dfce"].map((color,i)=><g key={i} opacity={.95-i*.13}>
          <path d={`M 600 ${78+i*55} l ${22-i*3} 28 -${22-i*3} 28 -${22-i*3} -28 z`} fill={color}/>
          <path d={`M ${80+i*51} ${180+i*9} v ${390-i*38} M ${1120-i*51} ${180+i*9} v ${390-i*38}`} stroke={color} strokeWidth={4-i*.5}/>
        </g>)}
        {Array.from({length:30},(_,i)=><circle key={i} cx={((i*167)%1100)+50} cy={26+(i*23)%100} r="1.5" fill="#ecf8ff" opacity=".72"/>)}
      </g>}
      {door.atmosphere==="cloud-room" && <g aria-hidden="true">
        {[0,1,2,3].map(i=><line key={i} x1={240+i*240} y1="0" x2={520+i*53} y2="150" stroke="#d7e6f7" strokeWidth="3"/>)}
        {Array.from({length:18},(_,i)=><ellipse key={i} cx={40+i*33} cy={765-(i%4)*19} rx={50-i*1.7} ry={17+i%5} fill="#f1f5fb" opacity=".78"/>)}
        {Array.from({length:18},(_,i)=><ellipse key={i} cx={1160-i*33} cy={765-(i%4)*19} rx={50-i*1.7} ry={17+i%5} fill="#f1f5fb" opacity=".78"/>)}
        {[0,1,2,3,4].map(i=><g key={i} fill={i%2===0?"#e6b1ca":"#f0d4e0"} stroke="#b8a1b7" strokeWidth="2">
          <rect x={18+i*65} y={660-i*20} width={68-i*9} height={23-i*2} rx="6"/><rect x={1114-i*56} y={660-i*20} width={68-i*9} height={23-i*2} rx="6"/>
        </g>)}
      </g>}
      {/* The architectural vanishing point is empty; paintings occupy the side bays. */}
      <ellipse cx="600" cy="385" rx="190" ry="235" fill="url(#fc-halo)" opacity="0.5" />
      {works.length>0 && <g aria-hidden="true">
        {[1,.73,.52,.36,.24,.15].flatMap((k,i)=>[-1,1].map((side,j)=>{
          const x=600+side*190*k,y=390-42*k,w=33*k,h=55*k;
          const work=works[(i+j)%works.length];
          return <g key={i*2+j} opacity={k*.82}>
            <rect x={x-w/2-1} y={y-h/2-1} width={w+2} height={h+2} fill={p.frame}/>
            <image href={work.image} x={x-w/2} y={y-h/2} width={w} height={h} preserveAspectRatio="xMidYMid meet"/>
          </g>;
        }))}
      </g>}
      {works.slice(0,4).map((work,i) => {
        const {x,y,width:w,height:h}=staticBayRect(i);
        return <g key={work.id}><rect x={x-5} y={y-5} width={w+10} height={h+10} fill={p.frame} stroke={p.frameGold} strokeWidth="3"/>
          <image href={work.image} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet"/></g>;
      })}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Composición                                                                 */
/* -------------------------------------------------------------------------- */

export function HubFallback({ phase, heading, station, doors, activeSlot, onSelectSlot }: HubFallbackProps) {
  const state = buildFallbackState(doors, heading, activeSlot);
  const inCorridor = state.mode === "corridor" && state.activeDoor !== null;
  const activeDoor = state.activeDoor;
  const activeTheme = state.activeTheme;
  const isIntro = phase === "intro";
  const selected = station > 0 ? state.activeWorks[station-1] : undefined;
  const gridStyle = { "--fb-ui": state.facingDoor.palette.ui } as CSSProperties;

  return (
    <div
      className={styles.fallback}
      data-testid="hub-fallback"
      data-mode={inCorridor ? "corridor" : isIntro ? "intro" : "room"}
      data-heading={state.heading}
      style={gridStyle}
    >
      {inCorridor && activeDoor && activeTheme ? (
        <div key={`${activeDoor.slot}-${activeTheme.id}`} className={styles.corridorScene} style={{background: activeDoor.palette.haze}}>
          {selected ? <div className={styles.stationArt} style={{background: activeDoor.palette.wall}}>
            <figure style={{borderColor: activeDoor.palette.frameGold, background: activeDoor.palette.frame}}>
              <img src={selected.image} width={selected.imageWidth} height={selected.imageHeight} alt={`${selected.title}, ${selected.artist}`} />
            </figure>
          </div> : <CorridorSvg door={activeDoor} works={state.activeWorks} />}
        </div>
      ) : (
        <div className={isIntro ? `${styles.roomScene} ${styles.roomIntro}` : styles.roomScene}>
          <RoomSvg door={state.facingDoor} />
          <button
            type="button"
            className={styles.portalHit}
            onClick={() => onSelectSlot(state.facingDoor.slot)}
            aria-label={`Entrar en ${state.facingDoor.label} (${state.facingDoor.cardinal})`}
            tabIndex={isIntro ? -1 : 0}
          />
        </div>
      )}

      {isIntro ? (
        <div className={styles.ceilingIntro} aria-hidden="true">
          <CeilingIntroSvg />
        </div>
      ) : null}
    </div>
  );
}
