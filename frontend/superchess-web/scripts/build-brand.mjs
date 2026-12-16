// Builds the SuperChess crest and app icons: a gold knight on a stone shield.
// Run: node scripts/build-brand.mjs
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// The Club knight, from scripts/build-art.mjs.
const KNIGHT =
  "M33.2 6.2C34.6 8 35.6 10 36 12.2C46.5 15.8 51.6 26.5 49.6 40C49.1 43.6 48.4 47 47.4 51.2L50 51.2C50.8 51.2 51 51.6 51 52.4L51 56.6C51 57.6 50.5 58 49.6 58L15.4 58C14.5 58 14 57.6 14 56.6L14 52.4C14 51.6 14.2 51.2 15 51.2L17.4 51.2C17.2 43.6 21.6 39.6 26 35.8C28.2 33.9 29.8 32 30.2 29.6C27.6 31.4 24.8 32 22 32.2C20.4 34.8 18.4 37.4 15.8 38C13.8 38.5 12.4 37.2 11.4 35.8C10.2 34.2 10.4 32.2 11.6 30.2C13.8 26.6 15.6 24 16.6 20.4C17.6 16.6 20.4 13.6 24.2 12.2C26.6 9.4 29.6 7.6 33.2 6.2Z";
const EYE = "M22.6 20.2a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z";
const STONE = "#1d1813";

const GOLD = `<linearGradient id="sc-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d995"/><stop offset=".55" stop-color="#d4a94e"/><stop offset="1" stop-color="#9c7230"/></linearGradient>`;

// small: drop the inner line, which turns to mush at favicon sizes.
const crest = ({ small = false } = {}) =>
  `<defs>${GOLD}</defs>` +
  `<path d="M32 3L56 10C56 34 48 50 32 61C16 50 8 34 8 10Z" fill="${STONE}" stroke="url(#sc-gold)" stroke-width="${small ? 4 : 2.6}" stroke-linejoin="round"/>` +
  (small ? "" : `<path d="M32 7.5L52 13.4C51.6 33.6 44.6 47.4 32 56.6C19.4 47.4 12.4 33.6 12 13.4Z" fill="none" stroke="#d4a94e" stroke-opacity=".35" stroke-width=".8"/>`) +
  `<g transform="translate(14.2 10.6) scale(.56)"><path d="${KNIGHT}" fill="url(#sc-gold)"/><path d="${EYE}" fill="${STONE}"/></g>`;

const svg = (body, { size = 64, bg } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">${bg ? `<rect width="64" height="64" fill="${bg}"/>` : ""}${body}</svg>`;

function write(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

write("public/brand/crest.svg", svg(crest(), { size: 128 }));
write("src/app/icon.svg", svg(crest({ small: true }), { size: 512 }));

// sharp ships with Next.js.
const sharp = createRequire(import.meta.url)("sharp");
const png = (source, size) =>
  sharp(Buffer.from(source), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

// Apple icons can't be transparent: the crest sits on dark stone, inset so iOS rounding doesn't clip it.
write(
  "src/app/apple-icon.png",
  await png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 84 84" width="512" height="512"><rect x="-10" y="-10" width="84" height="84" fill="#15110d"/>${crest()}</svg>`, 180)
);

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(svg(crest({ small: size < 48 }), { size: 512 }), size)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  header[at] = header[at + 1] = sizes[i];
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(image.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
write("src/app/favicon.ico", Buffer.concat([header, ...images]));
console.log("crest, icon.svg, apple-icon.png and favicon.ico written");
