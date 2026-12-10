// Renders the product images used by the seed (seed/images/*.jpg) from hand-written SVG illustrations.
// Own artwork: no photos, no real brands, no logos. Deterministic: same catalog -> same pictures.
//   pnpm images        (needs the Playwright Chromium build: npx playwright install chromium)
import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(await readFile(join(here, "catalog.json"), "utf8"));
const S = 1200;

const COLORS = {
  graphite: ["#2b2f36", "#4a505b", "#16181c"],
  sand: ["#cdbfa6", "#e3d8c4", "#9f9078"],
  silver: ["#c9ced6", "#e9ecf0", "#8d939c"],
  black: ["#1b1d21", "#3a3e46", "#0b0c0e"],
  navy: ["#1f2d4d", "#3b4d75", "#101a30"],
  white: ["#eef0f3", "#ffffff", "#b9bec6"],
  cyan: ["#0e7490", "#22d3ee", "#0b4f61"],
};

const grad = (id, [base, hi, lo], dir = "v") =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${dir === "h" ? 1 : 0}" y2="${dir === "h" ? 0 : 1}">` +
  `<stop offset="0" stop-color="${hi}"/><stop offset="0.55" stop-color="${base}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`;

const shadow = (cx, cy, rx, ry = rx * 0.12) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#shadow)"/>`;

const SHAPES = {
  headphones: (c) => `
    ${shadow(600, 930, 340)}
    <path d="M330 640 L330 520 Q330 250 600 250 Q870 250 870 520 L870 640" fill="none" stroke="url(#body)" stroke-width="52" stroke-linecap="round"/>
    <path d="M360 560 Q360 300 600 300 Q840 300 840 560" fill="none" stroke="${c[1]}" stroke-opacity="0.35" stroke-width="10"/>
    <rect x="255" y="560" width="170" height="300" rx="80" fill="url(#body)"/>
    <rect x="775" y="560" width="170" height="300" rx="80" fill="url(#body)"/>
    <rect x="395" y="600" width="60" height="220" rx="30" fill="${c[2]}" opacity="0.8"/>
    <rect x="745" y="600" width="60" height="220" rx="30" fill="${c[2]}" opacity="0.8"/>
    <rect x="280" y="590" width="30" height="120" rx="15" fill="#fff" opacity="0.18"/>
    <rect x="800" y="590" width="30" height="120" rx="15" fill="#fff" opacity="0.18"/>`,
  earbuds: (c) => `
    ${shadow(600, 900, 330)}
    <rect x="330" y="560" width="540" height="330" rx="150" fill="url(#body)"/>
    <path d="M345 700 L855 700" stroke="${c[2]}" stroke-width="6" opacity="0.6"/>
    <circle cx="600" cy="790" r="10" fill="#22d3ee"/>
    <g transform="translate(420 330) rotate(-18)"><ellipse cx="0" cy="0" rx="95" ry="110" fill="url(#body)"/><rect x="-28" y="60" width="56" height="170" rx="28" fill="url(#body)"/><ellipse cx="-20" cy="-30" rx="30" ry="22" fill="#fff" opacity="0.2"/></g>
    <g transform="translate(780 330) rotate(18)"><ellipse cx="0" cy="0" rx="95" ry="110" fill="url(#body)"/><rect x="-28" y="60" width="56" height="170" rx="28" fill="url(#body)"/><ellipse cx="20" cy="-30" rx="30" ry="22" fill="#fff" opacity="0.2"/></g>`,
  "speaker-pair": (c) => `
    ${shadow(600, 930, 420)}
    ${[330, 870].map((x) => `
    <rect x="${x - 170}" y="330" width="340" height="590" rx="36" fill="url(#body)"/>
    <circle cx="${x}" cy="480" r="62" fill="${c[2]}"/><circle cx="${x}" cy="480" r="30" fill="${c[1]}" opacity="0.5"/>
    <circle cx="${x}" cy="720" r="125" fill="${c[2]}"/><circle cx="${x}" cy="720" r="88" fill="${c[0]}"/><circle cx="${x}" cy="720" r="34" fill="${c[1]}" opacity="0.6"/>
    <rect x="${x - 150}" y="345" width="16" height="560" rx="8" fill="#fff" opacity="0.12"/>`).join("")}`,
  "speaker-portable": (c) => `
    ${shadow(600, 900, 360)}
    <rect x="230" y="430" width="740" height="440" rx="220" fill="url(#body)"/>
    <g fill="${c[2]}" opacity="0.55">${Array.from({ length: 9 }, (_, i) => Array.from({ length: 22 }, (_, j) => `<circle cx="${300 + j * 28.5}" cy="${520 + i * 32}" r="6"/>`).join("")).join("")}</g>
    <rect x="520" y="400" width="160" height="40" rx="20" fill="${c[2]}"/>
    <rect x="270" y="470" width="660" height="36" rx="18" fill="#fff" opacity="0.14"/>`,
  charger: (c) => `
    ${shadow(600, 920, 260)}
    <rect x="390" y="360" width="420" height="540" rx="70" fill="url(#body)"/>
    <rect x="420" y="380" width="50" height="480" rx="25" fill="#fff" opacity="0.16"/>
    <rect x="535" y="230" width="34" height="150" rx="10" fill="#9aa3ae"/><rect x="631" y="230" width="34" height="150" rx="10" fill="#9aa3ae"/>
    <rect x="520" y="470" width="160" height="46" rx="23" fill="${c[2]}"/><rect x="545" y="485" width="110" height="16" rx="8" fill="#0b0c0e"/>
    <rect x="520" y="560" width="160" height="46" rx="23" fill="${c[2]}"/><rect x="545" y="575" width="110" height="16" rx="8" fill="#0b0c0e"/>
    <circle cx="600" cy="790" r="9" fill="#22d3ee"/>`,
  "charger-multi": (c) => `
    ${shadow(600, 920, 300)}
    <rect x="350" y="330" width="500" height="580" rx="80" fill="url(#body)"/>
    <rect x="380" y="350" width="50" height="520" rx="25" fill="#fff" opacity="0.16"/>
    ${[440, 525, 610].map((y) => `<rect x="520" y="${y}" width="160" height="46" rx="23" fill="${c[2]}"/><rect x="545" y="${y + 15}" width="110" height="16" rx="8" fill="#0b0c0e"/>`).join("")}
    <rect x="505" y="700" width="190" height="62" rx="8" fill="${c[2]}"/><rect x="525" y="718" width="150" height="26" rx="3" fill="#0b0c0e"/>
    <circle cx="600" cy="840" r="9" fill="#22d3ee"/>`,
  cable: (c) => `
    ${shadow(600, 900, 360)}
    <g fill="none" stroke="url(#body)" stroke-width="34" stroke-linecap="round">
      <ellipse cx="600" cy="600" rx="300" ry="230"/><ellipse cx="600" cy="610" rx="250" ry="190"/><ellipse cx="600" cy="620" rx="200" ry="150"/>
    </g>
    <path d="M800 760 Q900 830 960 860" fill="none" stroke="url(#body)" stroke-width="34" stroke-linecap="round"/>
    <path d="M400 440 Q300 360 250 330" fill="none" stroke="url(#body)" stroke-width="34" stroke-linecap="round"/>
    <rect x="930" y="830" width="120" height="70" rx="20" fill="${c[1]}" transform="rotate(28 990 865)"/>
    <rect x="1020" y="855" width="60" height="34" rx="10" fill="#9aa3ae" transform="rotate(28 990 865)"/>
    <rect x="150" y="290" width="120" height="70" rx="20" fill="${c[1]}" transform="rotate(35 210 325)"/>
    <rect x="110" y="308" width="60" height="34" rx="10" fill="#9aa3ae" transform="rotate(35 210 325)"/>`,
  powerbank: (c) => `
    ${shadow(600, 930, 320)}
    <rect x="330" y="280" width="540" height="640" rx="70" fill="url(#body)"/>
    <rect x="360" y="300" width="50" height="600" rx="25" fill="#fff" opacity="0.15"/>
    <rect x="460" y="420" width="280" height="150" rx="18" fill="#0b0c0e"/>
    <text x="600" y="520" text-anchor="middle" font-family="Segoe UI, Arial" font-weight="700" font-size="84" fill="#22d3ee">98%</text>
    <rect x="470" y="880" width="110" height="26" rx="13" fill="${c[2]}"/><rect x="620" y="880" width="110" height="26" rx="13" fill="${c[2]}"/>`,
  hub: (c) => `
    ${shadow(600, 880, 420)}
    <rect x="200" y="560" width="800" height="230" rx="60" fill="url(#body)"/>
    <rect x="230" y="575" width="740" height="40" rx="20" fill="#fff" opacity="0.14"/>
    ${[290, 410, 530].map((x) => `<rect x="${x}" y="660" width="90" height="44" rx="6" fill="${c[2]}"/><rect x="${x + 12}" y="672" width="66" height="20" rx="3" fill="#0b0c0e"/>`).join("")}
    <rect x="650" y="660" width="120" height="44" rx="10" fill="${c[2]}"/><rect x="664" y="672" width="92" height="20" rx="4" fill="#0b0c0e"/>
    <rect x="800" y="655" width="110" height="56" rx="8" fill="${c[2]}"/><rect x="815" y="668" width="80" height="30" rx="4" fill="#0b0c0e"/>
    <path d="M200 675 Q120 675 110 560 Q100 420 160 360" fill="none" stroke="${c[0]}" stroke-width="30" stroke-linecap="round"/>
    <rect x="125" y="290" width="70" height="100" rx="18" fill="${c[1]}"/>`,
  dock: (c) => `
    ${shadow(600, 900, 380)}
    <rect x="260" y="420" width="680" height="460" rx="50" fill="url(#body)"/>
    <rect x="290" y="440" width="620" height="40" rx="20" fill="#fff" opacity="0.13"/>
    ${[330, 450, 570, 690].map((x) => `<rect x="${x}" y="760" width="100" height="44" rx="10" fill="${c[2]}"/><rect x="${x + 14}" y="772" width="72" height="20" rx="4" fill="#0b0c0e"/>`).join("")}
    <rect x="820" y="755" width="70" height="54" rx="6" fill="${c[2]}"/>
    <circle cx="340" cy="560" r="12" fill="#22d3ee"/>
    <text x="860" y="590" text-anchor="end" font-family="Segoe UI, Arial" font-weight="700" font-size="60" fill="${c[1]}" opacity="0.7">⚡</text>`,
  monitor: (c) => `
    ${shadow(600, 960, 300)}
    <rect x="160" y="190" width="880" height="540" rx="24" fill="url(#body)"/>
    <rect x="186" y="214" width="828" height="466" rx="8" fill="url(#screen)"/>
    <path d="M186 214 L640 214 L380 680 L186 680 Z" fill="#fff" opacity="0.06"/>
    <rect x="560" y="730" width="80" height="170" fill="${c[0]}"/>
    <rect x="400" y="890" width="400" height="44" rx="22" fill="url(#body)"/>`,
  webcam: (c) => `
    ${shadow(600, 920, 260)}
    <rect x="300" y="380" width="600" height="250" rx="125" fill="url(#body)"/>
    <circle cx="600" cy="505" r="95" fill="${c[2]}"/><circle cx="600" cy="505" r="70" fill="#0b0c0e"/>
    <circle cx="600" cy="505" r="40" fill="url(#lens)"/><circle cx="582" cy="487" r="12" fill="#fff" opacity="0.55"/>
    <circle cx="790" cy="505" r="10" fill="#22d3ee"/>
    <rect x="340" y="400" width="520" height="26" rx="13" fill="#fff" opacity="0.15"/>
    <path d="M520 630 L560 700 L640 700 L680 630 Z" fill="${c[2]}"/>
    <rect x="460" y="700" width="280" height="190" rx="20" fill="url(#body)"/>`,
  mic: (c) => `
    ${shadow(600, 950, 240)}
    <rect x="460" y="190" width="280" height="500" rx="140" fill="url(#body)"/>
    <g fill="${c[2]}" opacity="0.6">${Array.from({ length: 10 }, (_, i) => Array.from({ length: 7 }, (_, j) => `<circle cx="${510 + j * 30}" cy="${270 + i * 28}" r="6"/>`).join("")).join("")}</g>
    <rect x="490" y="210" width="40" height="440" rx="20" fill="#fff" opacity="0.14"/>
    <rect x="575" y="690" width="50" height="180" fill="${c[0]}"/>
    <ellipse cx="600" cy="905" rx="210" ry="48" fill="url(#body)"/>
    <circle cx="600" cy="610" r="12" fill="#22d3ee"/>`,
};

function svg(shape, colorKey, scene) {
  const c = COLORS[colorKey] ?? COLORS.graphite;
  const bg =
    scene === "studio"
      ? `<radialGradient id="bg" cx="0.5" cy="0.38" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#eef1f5"/><stop offset="1" stop-color="#dfe4eb"/></radialGradient>`
      : `<radialGradient id="bg" cx="0.5" cy="0.3" r="0.9"><stop offset="0" stop-color="#22324f"/><stop offset="0.7" stop-color="#121b2e"/><stop offset="1" stop-color="#0a1020"/></radialGradient>`;
  const floor = scene === "studio" ? "#e4e8ee" : "#0d1526";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>${bg}${grad("body", c)}
    <radialGradient id="shadow"><stop offset="0" stop-color="#000" stop-opacity="${scene === "studio" ? 0.28 : 0.6}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f3a5f"/><stop offset="0.5" stop-color="#0e7490"/><stop offset="1" stop-color="#1e1b4b"/></linearGradient>
    <radialGradient id="lens"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#0b0c0e"/></radialGradient>
  </defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <rect y="${S * 0.78}" width="${S}" height="${S * 0.22}" fill="${floor}" opacity="0.55"/>
  ${scene === "desk" ? `<rect x="0" y="${S * 0.78}" width="${S}" height="3" fill="#22d3ee" opacity="0.35"/>` : ""}
  ${SHAPES[shape](c)}
</svg>`;
}

const outDir = join(here, "images");
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: S, height: S } });
let n = 0;
for (const p of catalog.products) {
  for (const img of p.images) {
    await page.setContent(`<html><body style="margin:0">${svg(p.shape, img.color, img.scene)}</body></html>`);
    const buf = await page.locator("svg").screenshot({ type: "jpeg", quality: 88 });
    await writeFile(join(outDir, img.file), buf);
    n++;
  }
}
// Hero and category artwork for the storefront home page.
for (const extra of catalog.extraImages ?? []) {
  await page.setContent(`<html><body style="margin:0">${svg(extra.shape, extra.color, extra.scene)}</body></html>`);
  await writeFile(join(here, "..", extra.out), await page.locator("svg").screenshot({ type: "jpeg", quality: 88 }));
  n++;
}
await browser.close();
console.log(`rendered ${n} images`);
