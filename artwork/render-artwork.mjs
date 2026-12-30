import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

// Original, locally authored vector compositions. No source artwork or external
// image is read. All forms are procedural SVG geometry at the repository's
// established 1672×941 aspect ratio, rasterized and optimized by sharp.
const W = 1672;
const H = 941;
await mkdir("public", { recursive: true });

const station = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#07101a"/><stop offset=".55" stop-color="#182832"/><stop offset="1" stop-color="#3d4847"/></linearGradient>
 <linearGradient id="ground" x2="0" y2="1"><stop stop-color="#56605a"/><stop offset="1" stop-color="#10191d"/></linearGradient>
 <linearGradient id="wall" x2="1" y2=".35"><stop stop-color="#202b30"/><stop offset=".45" stop-color="#54605c"/><stop offset="1" stop-color="#1b282e"/></linearGradient>
 <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#91b9c1"/><stop offset="1" stop-color="#293e43"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#cfaa72" stop-opacity=".42"/><stop offset="1" stop-color="#cfaa72" stop-opacity="0"/></radialGradient>
 <filter id="soft"><feGaussianBlur stdDeviation="25"/></filter>
 <pattern id="rainlines" width="79" height="120" patternUnits="userSpaceOnUse" patternTransform="skewX(-8)"><path d="M4 0v46M39 71v35M70 17v30" stroke="#c2d4d5" stroke-opacity=".055" stroke-width="2"/></pattern>
</defs>
<rect width="1672" height="941" fill="url(#sky)"/>
<path d="M0 475 98 392 178 421 297 329 383 400 492 305 577 386 709 301 806 402 900 333 1011 421 1122 313 1210 394 1330 310 1406 398 1516 322 1592 397 1672 350v291H0Z" fill="#172327"/>
<path d="M0 528 112 455 202 471 315 387 401 475 506 372 600 465 716 379 797 458 909 386 1025 473 1129 367 1235 476 1345 374 1422 470 1544 378 1628 462 1672 428v220H0Z" fill="#283638"/>
<path d="M0 595 128 522 251 540 355 479 470 544 585 462 713 537 837 471 943 539 1073 463 1189 539 1322 470 1441 547 1570 476 1672 528v178H0Z" fill="#364342"/>
<ellipse cx="840" cy="682" rx="540" ry="160" fill="url(#glow)" filter="url(#soft)"/>
<path d="M0 627 211 581 410 615 568 580 733 612 886 579 1088 616 1287 583 1468 617 1672 576v365H0Z" fill="url(#ground)"/>
<!-- One original remote operations facility, composed as a broad low silhouette. -->
<path d="M386 613V478l81-45h736l79 48v132Z" fill="#111b20" stroke="#77827c" stroke-opacity=".45" stroke-width="5"/>
<path d="m386 478 81-45h736l79 48-80-12H466Z" fill="#718078"/>
<path d="M443 602V493l49-27h668l70 34v102Z" fill="url(#wall)"/>
<path d="M468 490 526 471v118h-58Zm87-18h62v117h-62Zm91 0h63v117h-63Zm92 0h62v117h-62Zm91 0h62v117h-62Zm91 0h62v117h-62Zm91 2h54v113h-54Z" fill="url(#glass)" stroke="#10191d" stroke-width="11"/>
<path d="M493 548h617M625 466v125m96-125v125m94-125v125m93-125v125m93-125v125" stroke="#172329" stroke-width="8"/>
<path d="M443 590h806v27H443Z" fill="#0d1519"/><path d="M480 607h722" stroke="#b7c5bc" stroke-opacity=".34" stroke-width="3"/>
<path d="M420 612h845v17H420Z" fill="#869087"/><path d="M509 630v35m121-35v35m121-35v35m121-35v35m121-35v35m121-35v35" stroke="#20292a" stroke-width="11"/>
<path d="M534 505h26v20h-26Zm112 0h26v20h-26Zm112 0h26v20h-26Zm112 0h26v20h-26Zm112 0h26v20h-26Zm112 0h26v20h-26Z" fill="#d4b47d" opacity=".8"/>
<path d="M396 498h-27v-92h27m868 92h29v-92h-29" fill="none" stroke="#687673" stroke-width="9"/>
<path d="M371 408h24m898 0h27" stroke="#b9d1d1" stroke-width="4" opacity=".7"/>
<!-- Fence, access road, sparse practical lamps and foreground rock silhouettes. -->
<path d="M184 652v-76h1295v76M184 596h1295" fill="none" stroke="#9ba9a3" stroke-opacity=".35" stroke-width="3"/>
<path d="M218 578v93m108 0v-93m108 0v93m108 0v-93m108 0v93m108 0v-93m108 0v93m108 0v-93m108 0v93m108 0v-93m108 0v93m108 0v-93m108 0v93" stroke="#8b9991" stroke-opacity=".26" stroke-width="2"/>
<path d="M244 580v-53m0 0 42 15m-42-15-18 5m1140 48v-61m0 0 47 14m-47-14-18 4" stroke="#aeb9ad" stroke-width="4"/>
<ellipse cx="246" cy="590" rx="100" ry="54" fill="#ccd8cb" opacity=".09"/><ellipse cx="1388" cy="580" rx="100" ry="52" fill="#d1d9cc" opacity=".09"/>
<path d="M0 753 133 693l104 27 81-37 124 52 122-39 84 47 120-39 116 46 105-52 125 50 100-42 130 51 118-29v213H0Z" fill="#10191d"/>
<path d="m0 816 220-42 115 31 180-50 99 47 178-38 139 54 148-50 139 41 162-46 112 34 180-44v188H0Z" fill="#10171a"/>
<rect width="1672" height="941" fill="url(#rainlines)"/>
<rect width="1672" height="941" fill="#071018" opacity=".12"/>
</svg>`;

const cabinetRows = [];
for (let i = 0; i < 9; i++) {
  const t = i / 8;
  const yTop = 318 + t * 290;
  const yBottom = 466 + t * 332;
  const rackWidth = 128 + t * 438;
  const innerGap = 46 + t * 176;
  for (const side of [-1, 1]) {
    const left = side < 0 ? 836 - innerGap - rackWidth : 836 + innerGap;
    const right = left + rackWidth;
    const height = yBottom - yTop;
    cabinetRows.push(`<g opacity="${0.97 - t * 0.11}">
      <path d="M${left} ${yTop+8*t}  ${right} ${yTop} ${right} ${yBottom} ${left} ${yBottom+13*t}Z" fill="#10191d" stroke="#65716e" stroke-opacity=".72" stroke-width="${2+t*5}"/>
      <path d="M${left+rackWidth*.06} ${yTop+13} ${right-rackWidth*.06} ${yTop+7} ${right-rackWidth*.06} ${yBottom-8} ${left+rackWidth*.06} ${yBottom-5}Z" fill="url(#rack)" stroke="#89918a" stroke-opacity=".5" stroke-width="${1+t*3}"/>
      ${Array.from({length: 8},(_,j)=>{const yy=yTop+22+(height-42)*j/7;const skew=side<0?1:-1;return `<path d="M${left+rackWidth*.1} ${yy+skew*t*3} ${right-rackWidth*.1} ${yy}" stroke="#7b8983" stroke-opacity=".7" stroke-width="${2+t*5}"/><path d="M${left+rackWidth*.15} ${yy+5} ${right-rackWidth*.15} ${yy+5}" stroke="#0b1114" stroke-width="${5+t*8}"/><circle cx="${side<0?right-rackWidth*.12:left+rackWidth*.12}" cy="${yy+4}" r="${1.4+t*2}" fill="${j===5?'#b7874e':'#799b87'}"/>`;}).join("")}
      <path d="M${left+rackWidth*.04} ${yTop+8}v${height-8}m${rackWidth*.92} 0v-${height-8}" stroke="#9ca8a1" stroke-opacity=".55" stroke-width="${2+t*4}"/>
    </g>`);
  }
}
const aisle = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <linearGradient id="roof" x2="0" y2="1"><stop stop-color="#0a1217"/><stop offset="1" stop-color="#293436"/></linearGradient>
 <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#56605d"/><stop offset="1" stop-color="#182124"/></linearGradient>
 <linearGradient id="rack" x2="1"><stop stop-color="#10181c"/><stop offset=".25" stop-color="#3a4647"/><stop offset=".55" stop-color="#151d20"/><stop offset=".88" stop-color="#65706c"/><stop offset="1" stop-color="#151d20"/></linearGradient>
 <radialGradient id="lamp"><stop stop-color="#e0dfc6" stop-opacity=".75"/><stop offset="1" stop-color="#c3d1ce" stop-opacity="0"/></radialGradient>
 <pattern id="floorGrid" width="112" height="75" patternUnits="userSpaceOnUse"><path d="M0 0h112M0 0v75" fill="none" stroke="#a4aaa1" stroke-opacity=".25" stroke-width="2"/></pattern>
</defs>
<rect width="1672" height="941" fill="#11191d"/>
<path d="M0 0h1672v637L836 636 0 637Z" fill="url(#roof)"/>
<path d="M0 0 836 326 836 636 0 941Z" fill="#1c282b"/><path d="M1672 0 836 326v310l836 305Z" fill="#202a2c"/>
<path d="M0 941 836 636 1672 941Z" fill="url(#floor)"/>
<path d="M0 941 836 636 1672 941" fill="url(#floorGrid)" opacity=".85"/>
<path d="M0 0 836 326 0 941Z" fill="#0c1418" opacity=".22"/><path d="M1672 0 836 326l836 615Z" fill="#0b1215" opacity=".24"/>
<ellipse cx="836" cy="627" rx="228" ry="85" fill="url(#lamp)"/>
<path d="M0 340 836 370 1672 340" stroke="#72807b" stroke-opacity=".25" stroke-width="10"/>
<path d="M0 87 836 354M1672 87 836 354" stroke="#73807b" stroke-opacity=".22" stroke-width="8"/>
<path d="M0 236 836 370M1672 236 836 370" stroke="#101719" stroke-width="28"/>
<path d="M0 246 836 374M1672 246 836 374" stroke="#718078" stroke-opacity=".45" stroke-width="5"/>
<path d="M836 160v190" stroke="#d6d8c8" stroke-opacity=".8" stroke-width="9"/><path d="M836 160v190" stroke="#f0edcf" stroke-opacity=".23" stroke-width="55"/>
${cabinetRows.join("")}
<path d="M0 651 836 566 1672 651" fill="none" stroke="#9ba49b" stroke-opacity=".42" stroke-width="4"/>
${Array.from({length:11},(_,i)=>{const t=i/10,y=603+t*285,w=42+t*210;return `<path d="M${836-w/2} ${y}h${w}v${3+t*5}h-${w}Z" fill="#11181a" stroke="#9aa29b" stroke-opacity=".38" stroke-width="${1+t*2}"/>${Array.from({length:8},(_,j)=>`<path d="M${836-w*.42+j*w*.12} ${y+3}v${3+t*5}" stroke="#a7aea5" stroke-opacity=".6" stroke-width="${1+t}"/>`).join("")}`}).join("")}
<path d="M64 72v420m1544-420v420M176 142v344m1320-344v344" stroke="#9ca8a1" stroke-opacity=".38" stroke-width="5"/>
<path d="M64 72h220m1104 0h220M176 142h160m1000 0h160" stroke="#bac1b4" stroke-opacity=".22" stroke-width="4"/>
<path d="M0 0h1672v941H0Z" fill="#071017" opacity=".14"/>
</svg>`;

await writeFile("artwork/station-original.svg", station.trim());
await writeFile("artwork/aisle-original.svg", aisle.trim());
for (const [name, svg] of [["station.webp", station], ["aisle.webp", aisle]]) {
  await sharp(Buffer.from(svg)).webp({ quality: 87, effort: 6, smartSubsample: true }).toFile(`public/${name}`);
}
console.log("Rendered original 1672×941 artwork to public/station.webp and public/aisle.webp");
