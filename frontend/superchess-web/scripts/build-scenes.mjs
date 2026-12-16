// Builds the background scenes in public/scenes from the source paintings in design/art-source.
// Run: node scripts/build-scenes.mjs
import sharp from "sharp";
import { mkdirSync, statSync } from "node:fs";

const src = new URL("../../../design/art-source/", import.meta.url);
const out = new URL("../public/scenes/", import.meta.url);
mkdirSync(out, { recursive: true });

const scenes = [
  ["battlefield", "superchess-hero-card.webp"],
  ["war-table", "superchess-hero.png"],
  ["war-room", "superchess-teaser.png"],
];

for (const [name, file] of scenes) {
  for (const width of [1920, 960]) {
    const target = new URL(`${name}-${width}.webp`, out);
    await sharp(new URL(file, src).pathname.replace(/^\/(\w:)/, "$1"))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width > 1000 ? 68 : 62, effort: 6 })
      .toFile(target.pathname.replace(/^\/(\w:)/, "$1"));
    console.log(name, width, Math.round(statSync(target).size / 1024) + " KB");
  }
}
