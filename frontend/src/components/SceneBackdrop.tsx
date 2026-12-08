import type { RoomId } from '../types/game'

/** Replaceable vector scenery. Hotspots and scenery share the same 1600 × 900 plane. */
export default function SceneBackdrop({ roomId }: { roomId: RoomId }) {
  return <svg className="scene-backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Placeholder facility room illustration">
    <defs>
      <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#172830"/><stop offset="1" stopColor="#0c161d"/></linearGradient>
      <linearGradient id="floor" x2="0" y2="1"><stop stopColor="#14242c"/><stop offset="1" stopColor="#080e13"/></linearGradient>
      <linearGradient id="glass" x2="0" y2="1"><stop stopColor="#24434c"/><stop offset="1" stopColor="#0b1c23"/></linearGradient>
      <pattern id="floor-grid" width="130" height="72" patternUnits="userSpaceOnUse"><path d="M0 0H130M0 0V72" stroke="#5d8990" strokeOpacity=".12" fill="none"/></pattern>
    </defs>
    <rect width="1600" height="900" fill="#071016"/>
    <path d="M0 0H1600V620L1200 590H400L0 620Z" fill="url(#wall)"/>
    <path d="M0 900V620L400 590H1200L1600 620V900Z" fill="url(#floor)"/>
    <path d="M0 900V620L400 590H1200L1600 620V900Z" fill="url(#floor-grid)"/>
    <path d="M0 0L260 100V648L0 736M1600 0L1340 100V648L1600 736M260 100H1340M260 100L400 590M1340 100L1200 590" fill="none" stroke="#35535b" strokeWidth="6"/>
    <path d="M80 0V680M1520 0V680M0 620H1600M400 590H1200" fill="none" stroke="#4a6870" strokeOpacity=".38" strokeWidth="3"/>
    <path d="M330 100H1270" stroke="#82b9c0" strokeOpacity=".27" strokeWidth="7"/>
    <path d="M400 870H1200M510 800H1090M610 730H990" stroke="#87bbc0" strokeOpacity=".1" strokeWidth="3"/>
    <g fill="#76ced4" opacity=".55"><rect x="285" y="94" width="96" height="5"/><rect x="1219" y="94" width="96" height="5"/></g>
    {roomId === 'room_01' ? <>
      <path d="M103 255H413V682H103Z" fill="#101d24" stroke="#49636b" strokeWidth="6"/>
      <path d="M135 285H381V451H135Z" fill="#1d333b" stroke="#507781" strokeWidth="4"/>
      <path d="M160 325H353M160 356H345M160 387H300" stroke="#88b5b5" strokeOpacity=".45" strokeWidth="7"/>
      <path d="M110 574H405V682H110Z" fill="#25353b" stroke="#557078" strokeWidth="4"/>
      <path d="M145 608H366M145 650H366" stroke="#83a9ad" strokeOpacity=".22" strokeWidth="4"/>
      <path d="M730 135H870L890 190H710Z" fill="#0a1419" stroke="#718f94" strokeWidth="5"/>
      <circle cx="800" cy="172" r="17" fill="#5a9ba3"/><circle cx="800" cy="172" r="8" fill="#a9e3e3"/>
      <path d="M1015 430H1290V650H1015Z" fill="#111e25" stroke="#4c6a73" strokeWidth="6"/>
      <path d="M1040 456H1265V575H1040Z" fill="url(#glass)" stroke="#6da4ad" strokeWidth="3"/>
      <path d="M1060 485H1200M1060 515H1240M1060 545H1160" stroke="#76c2c8" strokeOpacity=".6" strokeWidth="7"/>
      <path d="M1300 176H1510V698H1300Z" fill="#0b151a" stroke="#57717a" strokeWidth="8"/>
      <path d="M1343 212H1465V648H1343Z" fill="#182a31" stroke="#3d626b" strokeWidth="3"/>
      <path d="M1359 238H1450" stroke="#9abec1" strokeOpacity=".45" strokeWidth="7"/>
      <rect x="1477" y="430" width="13" height="72" fill="#d0a079"/>
    </> : roomId === 'room_02' ? <>
      <path d="M92 124H420V675H92Z" fill="#111e24" stroke="#4d6971" strokeWidth="6"/>
      <path d="M120 159H390V366H120Z" fill="url(#glass)" stroke="#6d9ba4" strokeWidth="4"/>
      <path d="M145 201H340M145 242H365M145 283H310" stroke="#86c0c3" strokeOpacity=".55" strokeWidth="8"/>
      <path d="M120 515H390V658H120Z" fill="#293b40" stroke="#789196" strokeWidth="3"/>
      <path d="M485 235H1055V655H485Z" fill="#0a141a" stroke="#57767c" strokeWidth="9"/>
      <path d="M520 273H1020V600H520Z" fill="#1b3138" stroke="#45656d" strokeWidth="4"/>
      <path d="M560 325H980M560 410H980M560 495H980" stroke="#779499" strokeOpacity=".55" strokeWidth="8"/>
      <g fill="#6fc5c6"><circle cx="616" cy="365" r="14"/><circle cx="770" cy="450" r="14"/><circle cx="914" cy="535" r="14"/></g>
      <path d="M1070 500H1260V710H1070Z" fill="#1a2a30" stroke="#64828a" strokeWidth="6"/>
      <path d="M1300 178H1510V700H1300Z" fill="#0b151a" stroke="#57717a" strokeWidth="8"/>
      <path d="M1343 212H1465V648H1343Z" fill="#192b31" stroke="#3d626b" strokeWidth="3"/>
      <rect x="1477" y="430" width="13" height="72" fill="#d0a079"/>
    </> : <>
      <path d="M152 275H398V666H152Z" fill="#101d23" stroke="#48656c" strokeWidth="6"/>
      <path d="M190 312H360V480H190Z" fill="url(#glass)" stroke="#78aeb4" strokeWidth="4"/>
      <path d="M590 112H1010V315H590Z" fill="#0e1e25" stroke="#6a969c" strokeWidth="7"/>
      <path d="M620 145H980V280H620Z" fill="url(#glass)" stroke="#4d7780" strokeWidth="3"/>
      <circle cx="800" cy="210" r="54" fill="none" stroke="#86c5c6" strokeWidth="5" strokeOpacity=".8"/>
      <path d="M670 210H730M870 210H930M800 150V180M800 240V270" stroke="#94d6d4" strokeWidth="4"/>
      <path d="M630 365H970V643H630Z" fill="#11232a" stroke="#5c8990" strokeWidth="7"/>
      <path d="M670 405H930V575H670Z" fill="url(#glass)" stroke="#5d9ba2" strokeWidth="3"/>
      <path d="M690 448H905M690 488H880M690 528H825" stroke="#91c1c2" strokeOpacity=".55" strokeWidth="7"/>
      <path d="M1210 302H1450V670H1210Z" fill="#101d22" stroke="#5f7c82" strokeWidth="6"/>
      <circle cx="1330" cy="485" r="80" fill="none" stroke="#7aa6a9" strokeWidth="6"/>
      <circle cx="1330" cy="485" r="42" fill="#182f34" stroke="#9fd1cf" strokeWidth="4"/>
      <path d="M682 748H918V860H682Z" fill="#0d1b20" stroke="#55747c" strokeWidth="5"/>
    </>}
    <path d="M18 28H148M18 28V95M1582 28H1452M1582 28V95M18 872H148M18 872V805M1582 872H1452M1582 872V805" fill="none" stroke="#6db9bc" strokeOpacity=".55" strokeWidth="3"/>
  </svg>
}
