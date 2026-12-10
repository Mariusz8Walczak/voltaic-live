import type { Image } from "../types.js";

/**
 * Deterministic SVG placeholder (no network, no licensed photos - ADR-006 / NFR-011-04).
 * Same input -> byte-identical data URI.
 */
export type PlaceholderShape =
  | "table" | "chair" | "sofa" | "lamp" | "shelf" | "vase" | "scene"
  | "bottle" | "bottles" | "box" | "fruit"
  | "shirt" | "dress" | "shoe" | "bag"
  | "ring" | "necklace" | "earrings"
  | "phone" | "laptop" | "headphones" | "watch"
  | "basket" | "loaf";

export function placeholderImage(
  label: string,
  hue: number,
  shape: PlaceholderShape = "scene",
  width = 800,
  height = 1000,
  vivid = false,
): Image {
  const bg1 = vivid ? `hsl(${hue} 70% 90%)` : `hsl(${hue} 22% 88%)`;
  const bg2 = vivid ? `hsl(${hue} 65% 80%)` : `hsl(${hue} 18% 76%)`;
  const ink = vivid ? `hsl(${hue} 75% 42%)` : `hsl(${hue} 25% 38%)`;
  const cx = width / 2;
  const base = height * 0.72;
  const s = Math.min(width, height) / 800;
  const shapes: Record<string, string> = {
    table: `<rect x="${cx - 260 * s}" y="${base - 190 * s}" width="${520 * s}" height="${26 * s}" rx="${6 * s}"/><rect x="${cx - 230 * s}" y="${base - 170 * s}" width="${20 * s}" height="${170 * s}"/><rect x="${cx + 210 * s}" y="${base - 170 * s}" width="${20 * s}" height="${170 * s}"/>`,
    chair: `<rect x="${cx - 90 * s}" y="${base - 330 * s}" width="${22 * s}" height="${330 * s}"/><rect x="${cx - 90 * s}" y="${base - 150 * s}" width="${190 * s}" height="${24 * s}" rx="${5 * s}"/><rect x="${cx + 78 * s}" y="${base - 130 * s}" width="${20 * s}" height="${130 * s}"/>`,
    sofa: `<rect x="${cx - 290 * s}" y="${base - 210 * s}" width="${580 * s}" height="${120 * s}" rx="${40 * s}"/><rect x="${cx - 310 * s}" y="${base - 130 * s}" width="${620 * s}" height="${100 * s}" rx="${30 * s}"/><rect x="${cx - 270 * s}" y="${base - 30 * s}" width="${16 * s}" height="${30 * s}"/><rect x="${cx + 254 * s}" y="${base - 30 * s}" width="${16 * s}" height="${30 * s}"/>`,
    lamp: `<path d="M${cx - 110 * s} ${base - 380 * s} L${cx + 110 * s} ${base - 380 * s} L${cx + 70 * s} ${base - 470 * s} L${cx - 70 * s} ${base - 470 * s} Z"/><rect x="${cx - 6 * s}" y="${base - 380 * s}" width="${12 * s}" height="${370 * s}"/><ellipse cx="${cx}" cy="${base - 8 * s}" rx="${90 * s}" ry="${14 * s}"/>`,
    shelf: `<rect x="${cx - 200 * s}" y="${base - 480 * s}" width="${18 * s}" height="${480 * s}"/><rect x="${cx + 182 * s}" y="${base - 480 * s}" width="${18 * s}" height="${480 * s}"/><rect x="${cx - 200 * s}" y="${base - 360 * s}" width="${400 * s}" height="${16 * s}"/><rect x="${cx - 200 * s}" y="${base - 230 * s}" width="${400 * s}" height="${16 * s}"/><rect x="${cx - 200 * s}" y="${base - 100 * s}" width="${400 * s}" height="${16 * s}"/>`,
    vase: `<path d="M${cx - 60 * s} ${base} C${cx - 140 * s} ${base - 120 * s} ${cx - 90 * s} ${base - 220 * s} ${cx - 40 * s} ${base - 300 * s} L${cx + 40 * s} ${base - 300 * s} C${cx + 90 * s} ${base - 220 * s} ${cx + 140 * s} ${base - 120 * s} ${cx + 60 * s} ${base} Z"/>`,
    bottle: `<rect x="${cx - 70 * s}" y="${base - 330 * s}" width="${140 * s}" height="${330 * s}" rx="${28 * s}"/><rect x="${cx - 30 * s}" y="${base - 420 * s}" width="${60 * s}" height="${100 * s}" rx="${10 * s}"/><rect x="${cx - 36 * s}" y="${base - 445 * s}" width="${72 * s}" height="${30 * s}" rx="${6 * s}"/><rect x="${cx - 70 * s}" y="${base - 240 * s}" width="${140 * s}" height="${110 * s}" fill="#fff" opacity="0.55"/>`,
    bottles: [-170, 0, 170].map((dx, i) => `<rect x="${cx + dx * s - 55 * s}" y="${base - (260 + i * 20) * s}" width="${110 * s}" height="${(260 + i * 20) * s}" rx="${22 * s}"/><rect x="${cx + dx * s - 22 * s}" y="${base - (330 + i * 20) * s}" width="${44 * s}" height="${80 * s}" rx="${8 * s}"/>`).join(""),
    box: `<rect x="${cx - 200 * s}" y="${base - 260 * s}" width="${400 * s}" height="${260 * s}" rx="${12 * s}"/><rect x="${cx - 200 * s}" y="${base - 260 * s}" width="${400 * s}" height="${50 * s}" rx="${12 * s}" opacity="0.6"/><circle cx="${cx + 140 * s}" cy="${base - 140 * s}" r="${26 * s}" fill="#fff" opacity="0.7"/>`,
    fruit: `<circle cx="${cx - 90 * s}" cy="${base - 130 * s}" r="${130 * s}"/><circle cx="${cx + 120 * s}" cy="${base - 100 * s}" r="${100 * s}" opacity="0.8"/><path d="M${cx - 90 * s} ${base - 260 * s} q${40 * s} ${-70 * s} ${110 * s} ${-60 * s} q${-50 * s} ${40 * s} ${-110 * s} ${60 * s}Z"/>`,
    shirt: `<path d="M${cx - 80 * s} ${base - 420 * s} L${cx - 200 * s} ${base - 360 * s} L${cx - 250 * s} ${base - 250 * s} L${cx - 170 * s} ${base - 220 * s} L${cx - 150 * s} ${base - 270 * s} L${cx - 150 * s} ${base - 20 * s} L${cx + 150 * s} ${base - 20 * s} L${cx + 150 * s} ${base - 270 * s} L${cx + 170 * s} ${base - 220 * s} L${cx + 250 * s} ${base - 250 * s} L${cx + 200 * s} ${base - 360 * s} L${cx + 80 * s} ${base - 420 * s} Q${cx} ${base - 360 * s} ${cx - 80 * s} ${base - 420 * s}Z"/>`,
    dress: `<path d="M${cx - 60 * s} ${base - 470 * s} L${cx + 60 * s} ${base - 470 * s} L${cx + 80 * s} ${base - 300 * s} L${cx + 220 * s} ${base - 10 * s} L${cx - 220 * s} ${base - 10 * s} L${cx - 80 * s} ${base - 300 * s}Z"/><rect x="${cx - 70 * s}" y="${base - 310 * s}" width="${140 * s}" height="${16 * s}" fill="#fff" opacity="0.5"/>`,
    shoe: `<path d="M${cx - 260 * s} ${base - 40 * s} L${cx - 260 * s} ${base - 190 * s} L${cx - 120 * s} ${base - 190 * s} Q${cx - 60 * s} ${base - 100 * s} ${cx + 160 * s} ${base - 90 * s} Q${cx + 260 * s} ${base - 80 * s} ${cx + 260 * s} ${base - 40 * s}Z"/><rect x="${cx - 260 * s}" y="${base - 40 * s}" width="${520 * s}" height="${28 * s}" rx="${10 * s}" opacity="0.7"/>`,
    bag: `<rect x="${cx - 190 * s}" y="${base - 300 * s}" width="${380 * s}" height="${290 * s}" rx="${30 * s}"/><path d="M${cx - 110 * s} ${base - 300 * s} Q${cx - 110 * s} ${base - 450 * s} ${cx} ${base - 450 * s} Q${cx + 110 * s} ${base - 450 * s} ${cx + 110 * s} ${base - 300 * s}" fill="none" stroke="${ink}" stroke-width="${18 * s}"/>`,
    ring: `<circle cx="${cx}" cy="${base - 200 * s}" r="${150 * s}" fill="none" stroke="${ink}" stroke-width="${34 * s}"/><path d="M${cx - 50 * s} ${base - 360 * s} L${cx} ${base - 420 * s} L${cx + 50 * s} ${base - 360 * s} L${cx} ${base - 330 * s}Z"/>`,
    necklace: `<path d="M${cx - 220 * s} ${base - 460 * s} Q${cx} ${base - 60 * s} ${cx + 220 * s} ${base - 460 * s}" fill="none" stroke="${ink}" stroke-width="${10 * s}"/><circle cx="${cx}" cy="${base - 230 * s}" r="${40 * s}"/>`,
    earrings: `<circle cx="${cx - 110 * s}" cy="${base - 380 * s}" r="${14 * s}"/><circle cx="${cx + 110 * s}" cy="${base - 380 * s}" r="${14 * s}"/><path d="M${cx - 110 * s} ${base - 370 * s} L${cx - 160 * s} ${base - 160 * s} L${cx - 60 * s} ${base - 160 * s}Z"/><path d="M${cx + 110 * s} ${base - 370 * s} L${cx + 60 * s} ${base - 160 * s} L${cx + 160 * s} ${base - 160 * s}Z"/>`,
    phone: `<rect x="${cx - 110 * s}" y="${base - 450 * s}" width="${220 * s}" height="${440 * s}" rx="${34 * s}"/><rect x="${cx - 92 * s}" y="${base - 420 * s}" width="${184 * s}" height="${380 * s}" rx="${18 * s}" fill="#fff" opacity="0.35"/>`,
    laptop: `<rect x="${cx - 230 * s}" y="${base - 330 * s}" width="${460 * s}" height="${280 * s}" rx="${14 * s}"/><rect x="${cx - 210 * s}" y="${base - 310 * s}" width="${420 * s}" height="${240 * s}" fill="#fff" opacity="0.35"/><path d="M${cx - 290 * s} ${base - 40 * s} L${cx + 290 * s} ${base - 40 * s} L${cx + 260 * s} ${base - 10 * s} L${cx - 260 * s} ${base - 10 * s}Z"/>`,
    headphones: `<path d="M${cx - 170 * s} ${base - 150 * s} L${cx - 170 * s} ${base - 250 * s} Q${cx - 170 * s} ${base - 450 * s} ${cx} ${base - 450 * s} Q${cx + 170 * s} ${base - 450 * s} ${cx + 170 * s} ${base - 250 * s} L${cx + 170 * s} ${base - 150 * s}" fill="none" stroke="${ink}" stroke-width="${26 * s}"/><rect x="${cx - 210 * s}" y="${base - 250 * s}" width="${90 * s}" height="${160 * s}" rx="${30 * s}"/><rect x="${cx + 120 * s}" y="${base - 250 * s}" width="${90 * s}" height="${160 * s}" rx="${30 * s}"/>`,
    watch: `<rect x="${cx - 60 * s}" y="${base - 470 * s}" width="${120 * s}" height="${460 * s}" rx="${30 * s}" opacity="0.6"/><circle cx="${cx}" cy="${base - 240 * s}" r="${120 * s}"/><circle cx="${cx}" cy="${base - 240 * s}" r="${92 * s}" fill="#fff" opacity="0.4"/>`,
    basket: `<path d="M${cx - 240 * s} ${base - 220 * s} L${cx + 240 * s} ${base - 220 * s} L${cx + 190 * s} ${base - 10 * s} L${cx - 190 * s} ${base - 10 * s}Z"/><circle cx="${cx - 90 * s}" cy="${base - 260 * s}" r="${70 * s}" opacity="0.8"/><circle cx="${cx + 40 * s}" cy="${base - 280 * s}" r="${80 * s}" opacity="0.7"/><circle cx="${cx + 150 * s}" cy="${base - 250 * s}" r="${55 * s}" opacity="0.8"/>`,
    loaf: `<path d="M${cx - 250 * s} ${base - 20 * s} L${cx - 250 * s} ${base - 160 * s} Q${cx - 250 * s} ${base - 300 * s} ${cx} ${base - 300 * s} Q${cx + 250 * s} ${base - 300 * s} ${cx + 250 * s} ${base - 160 * s} L${cx + 250 * s} ${base - 20 * s}Z"/>`,
    scene: `<rect x="${cx - 300 * s}" y="${base - 160 * s}" width="${600 * s}" height="${110 * s}" rx="${36 * s}"/><path d="M${cx + 200 * s} ${base - 420 * s} L${cx + 300 * s} ${base - 420 * s} L${cx + 275 * s} ${base - 480 * s} L${cx + 225 * s} ${base - 480 * s} Z"/><rect x="${cx + 246 * s}" y="${base - 420 * s}" width="${8 * s}" height="${380 * s}"/>`,
  };
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/>` +
    `<rect y="${base}" width="100%" height="${height - base}" fill="${bg2}" opacity="0.6"/>` +
    `<g fill="${ink}" opacity="0.85">${shapes[shape]}</g></svg>`;
  return { src: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, alt: label, width, height };
}
