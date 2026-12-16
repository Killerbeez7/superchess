// Checks every text, control and board colour pair in src/app/tokens.css.
// Run from this package: node scripts/check-token-contrast.mjs
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/tokens.css", import.meta.url), "utf8");

function block(selector) {
  const vars = {};
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const names = selectors.replace(/\/\*[\s\S]*?\*\//g, "").split(",").map((s) => s.trim());
    if (!names.includes(selector)) continue;
    for (const [, name, l, c, h] of body.matchAll(
      /--sc-([\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g
    )) {
      vars[name] = [+l, +c, +h];
    }
  }
  return vars;
}

function rgb([L, C, H]) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const luminance = (c) => {
  const [r, g, b] = rgb(c).map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const root = block(":root");
const themes = { dark: root, light: { ...root, ...block('[data-theme="light"]') } };
const boards = Object.fromEntries(
  ["arena", "walnut", "slate", "moss"].map((n) => [n, { ...root, ...block(`[data-board="${n}"]`) }])
);

const uiPairs = [
  ...["canvas", "surface", "well", "raised"].flatMap((bg) => [
    ["ink", bg, 4.5],
    ["ink-muted", bg, 4.5],
  ]),
  ...["canvas", "surface", "well"].map((bg) => ["ink-faint", bg, 4.5]),
  ...["canvas", "surface"].flatMap((bg) => [
    ["green-ink", bg, 4.5],
    ["brass-ink", bg, 4.5],
    ["danger-ink", bg, 4.5],
    ["line-control", bg, 3],
    ["focus", bg, 3],
  ]),
  ["line-control", "well", 3],
  ["ink", "brass-soft", 4.5],
  ["brass-ink", "brass-soft", 4.5],
  ["ink-muted", "brass-soft", 4.5],
  ["on-brass", "brass", 4.5],
  ["green", "surface", 2],
  ["ink", "green-soft", 4.5],
  ["green-ink", "green-soft", 4.5],
  ["ink", "brass-soft", 4.5],
  ["brass-ink", "brass-soft", 4.5],
  ["danger-ink", "danger-soft", 4.5],
  ["on-green", "green", 4.5],
  ["on-green", "green-hover", 4.5],
  ["on-green", "green-press", 4.5],
  ["on-brass", "brass", 4.5],
  ["on-danger", "danger", 4.5],
  ["on-warning", "warning", 4.5],
];
const boardPairs = [
  ["board-on-light", "board-light", 4.5],
  ["board-on-dark", "board-dark", 4.5],
  ["board-hint", "board-light", 3],
  ["board-hint", "board-dark", 3],
  ["board-hint", "board-last-light", 3],
  ["board-hint", "board-last-dark", 3],
  ["board-check", "board-light", 3],
  ["board-check-ring", "board-check", 4.5],
  ["board-light", "board-dark", 2],
];

let failed = 0;
let lowest = {};
for (const [group, sets, pairs] of [["theme", themes, uiPairs], ["board", boards, boardPairs]]) {
  for (const [name, vars] of Object.entries(sets)) {
    for (const [fg, bg, min] of pairs) {
      const value = ratio(vars[fg], vars[bg]);
      const key = `${group} ${name} (needs ${min})`;
      if (!lowest[key] || value < lowest[key][0]) lowest[key] = [value, `${fg} on ${bg}`];
      if (value < min) {
        failed++;
        console.log(`FAIL ${name}: ${fg} on ${bg} ${value.toFixed(2)} < ${min}`);
      }
    }
  }
}
for (const [key, [value, pair]] of Object.entries(lowest)) {
  console.log(`${key}: lowest ${value.toFixed(2)} (${pair})`);
}
let total = 0;
for (const [, sets, pairs] of [["theme", themes, uiPairs], ["board", boards, boardPairs]]) total += Object.keys(sets).length * pairs.length;
console.log(failed ? `${failed} of ${total} pairs fail` : `All ${total} pairs pass`);
process.exit(failed ? 1 : 0);
