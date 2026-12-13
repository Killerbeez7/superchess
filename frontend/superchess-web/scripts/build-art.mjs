// Draws every SuperChess illustration from one set of shapes: pieces, board
// textures, empty states, backdrop, logo and app icons.
// Run from this package after changing a shape: node scripts/build-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";

// 64-unit box. Half profiles: [dx from centre, y] points, mirrored so every piece is exactly symmetric.
const f = (n) => +n.toFixed(2);
// segs: start [dx,y] then ["L",dx,y] or ["C",x1,y1,x2,y2,x,y]; runs top centre -> bottom centre down the right side
function mirror(start, segs, c = 32) {
  let d = `M${f(c + start[0])} ${f(start[1])}`,
    pts = [start];
  for (const s of segs) {
    const a = s.slice(1);
    d += s[0] + a.map((v, i) => f(i % 2 ? v : c + v)).join(" ");
    pts.push(a.slice(-2));
  }
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i],
      to = pts[i];
    if (s[0] === "L") d += `L${f(c - to[0])} ${f(to[1])}`;
    else {
      const [x1, y1, x2, y2] = s.slice(1);
      d += `C${f(c - x2)} ${f(y2)} ${f(c - x1)} ${f(y1)} ${f(c - to[0])} ${f(to[1])}`;
    }
  }
  return d + "Z";
}
// shared slab foot: bracket curve from the body into a heavy slab
const foot = (bx, by, w) => [
  ["C", bx + 0.3, by + 5, w - 5, 49.5, w - 2.2, 51.2],
  ["L", w - 1, 51.2],
  ["C", w - 0.2, 51.2, w, 51.6, w, 52.4],
  ["L", w, 56.6],
  ["C", w, 57.6, w - 0.5, 58, w - 1.4, 58],
  ["L", 0, 58],
];
const collar = (w, y, h) => [
  ["L", w - 1.2, y],
  ["C", w + 0.4, y, w + 0.4, y + h, w - 1.2, y + h],
];
const pawn = mirror(
  [0, 13.5],
  [
    ["C", 5, 13.5, 8.8, 17.2, 8.8, 22],
    ["C", 8.8, 25.2, 7.2, 27.9, 4.8, 29.6],
    ...collar(10.4, 29.6, 4),
    ["L", 5.4, 33.6],
    ...foot(5.4, 40, 16),
  ],
);
const rook = mirror(
  [0, 11],
  [
    ["L", 3.6, 11],
    ["L", 3.6, 16.5],
    ["L", 8.2, 16.5],
    ["L", 8.2, 11],
    ["L", 15, 11],
    ["L", 15, 21.5],
    ["C", 15, 24, 12.6, 25.6, 10.4, 26.8],
    ["C", 10.6, 33, 10.8, 37, 11.4, 41],
    ...foot(11.4, 42, 18.4),
  ],
);
const bishop = mirror(
  [0, 5.2],
  [
    ["C", 2.1, 5.2, 3.7, 6.8, 3.7, 8.8],
    ["C", 3.7, 10.2, 3, 11.3, 2, 12],
    ["C", 8.2, 16.6, 11.8, 22.4, 11.8, 28],
    ["C", 11.8, 32, 9.6, 35, 6.4, 37],
    ...collar(12, 37, 4.2),
    ["L", 5.8, 41.2],
    ...foot(5.8, 43, 17.4),
  ],
);
const queen = mirror(
  [0, 14],
  [
    ["L", 5.2, 27.5],
    ["L", 11.4, 13.6],
    ["L", 13.4, 29.2],
    ["L", 21.4, 18.6],
    ["C", 19.4, 26.5, 16.4, 32, 14, 37.4],
    ...collar(15.4, 37.4, 4),
    ["L", 10.6, 41.4],
    ...foot(10.6, 43, 19.6),
  ],
);
const balls = [
  [0, 10.2],
  [-12.2, 10],
  [12.2, 10],
  [-22.9, 15.6],
  [22.9, 15.6],
]
  .map(([x, y]) => `M${f(32 + x - 3.7)} ${y}a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0Z`)
  .join("");
const king = mirror(
  [0, 4],
  [
    ["L", 3, 4],
    ["L", 2.5, 8.4],
    ["L", 7, 7.9],
    ["L", 7, 13.7],
    ["L", 2.5, 13.2],
    ["L", 2.9, 19.6],
    ["C", 6.4, 17.4, 10.4, 16.6, 14, 17.6],
    ["C", 19.4, 19.2, 21.6, 24.6, 19.6, 29.8],
    ["C", 18.4, 32.8, 16.2, 34.8, 14.6, 37.4],
    ...collar(15.8, 37.4, 4),
    ["L", 11.2, 41.4],
    ...foot(11.2, 43, 19.6),
  ],
);
const knight =
  "M33.2 6.2C34.600 8 35.600 10 36 12.200C46.500 15.800 51.600 26.500 49.600 40C49.100 43.600 48.400 47 47.400 51.200L50 51.200C50.800 51.200 51 51.600 51 52.400L51 56.600C51 57.600 50.500 58 49.600 58L15.400 58C14.500 58 14 57.600 14 56.600L14 52.400C14 51.600 14.200 51.200 15 51.200L17.400 51.200C17.200 43.600 21.600 39.600 26 35.800C28.200 33.900 29.800 32 30.200 29.600C27.600 31.400 24.800 32 22 32.200C20.400 34.800 18.400 37.400 15.800 38C13.800 38.500 12.400 37.200 11.400 35.800C10.200 34.200 10.400 32.200 11.600 30.200C13.800 26.600 15.600 24 16.600 20.400C17.600 16.600 20.400 13.600 24.200 12.200C26.600 9.400 29.600 7.600 33.200 6.200Z";
// accents: lines cut into the wood
const A = {
  pawn: ["M20.5 51.200H43.500"],
  rook: ["M21.800 26.800H42.200", "M17 51.200H47"],
  bishop: ["M36.200 18.600L29.400 27.400", "M26 37H38", "M18 51.200H46"],
  queen: ["M18.400 37.400H45.600", "M16 51.200H48"],
  king: ["M32 20V37", "M17.800 37.400H46.200", "M16 51.200H48"],
  knight: ["M37.400 17.800C43.600 22 46 30 44 40.500", "M17.600 51.200H47.200"],
};
const S = {
  pawn: [pawn],
  rook: [rook],
  bishop: [bishop],
  queen: [balls, queen],
  king: [king],
  knight: [knight],
};
const EYE = "M22.600 20.200a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z",
  NOSE = "M14.600 33.400L16 32.200";
const C = {
  white: { fill: "#f7f1e3", line: "#2a2018" },
  black: { fill: "#2e241c", line: "#14100c", rim: "#f1e6cd", cut: "#dcc9a3" },
};
function piece(type, color) {
  const c = C[color],
    body = S[type].join(""),
    cuts = A[type].join("") + (type === "knight" ? NOSE : "");
  const w = color === "white";
  const b = w
    ? `<path fill="${c.fill}" stroke="${c.line}" stroke-width="2.800" d="${body}"/>`
    : `<path fill="${c.rim}" stroke="${c.rim}" stroke-width="4.400" d="${body}"/><path fill="${c.fill}" stroke="${c.fill}" stroke-width="1.600" d="${body}"/>`;
  const cutC = w ? c.line : c.cut;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128" stroke-linejoin="round">${b}<path fill="none" stroke="${cutC}" stroke-width="2.400" stroke-linecap="round" d="${cuts}"/>${type === "knight" ? `<path fill="${cutC}" d="${EYE}"/>` : ""}</svg>`;
}
const types = ["king", "queen", "rook", "bishop", "knight", "pawn"];

const n = (v) => +v.toFixed(1);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  R = (a, b) => a + rnd() * (b - a);
const inner = (s) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
// ---- textures: transparent overlays, one 4x4-square tile, repeated twice each way
function texture(kind) {
  seed = { walnut: 11, slate: 23, moss: 41 }[kind];
  const dark = [],
    light = [];
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const X = x * 100,
        Y = y * 100,
        isDark = (x + y) % 2;
      if (kind === "walnut") {
        const k = isDark ? 9 : 6,
          drift = R(-5, 5);
        for (let i = 0; i < k; i++) {
          const a = Y + 6 + ((i + R(0.1, 0.8)) * 88) / k,
            b = Math.min(Y + 98, Math.max(Y + 2, a + drift + R(-2, 2))),
            m = R(-5, 5);
          const from = rnd() < 0.3 ? R(10, 45) : 0,
            to = rnd() < 0.3 ? R(60, 92) : 100;
          (isDark ? dark : light).push(
            `M${n(X + from)} ${n(a)}C${n(X + from + 25)} ${n(Math.max(Y + 2, Math.min(Y + 98, a + m)))} ${n(X + to - 30)} ${n(Math.max(Y + 2, Math.min(Y + 98, b - m)))} ${n(X + to)} ${n(b)}`,
          );
        }
      }
      if (kind === "slate") {
        for (let i = 0; i < 3; i++) {
          const a = R(Y + 8, Y + 92),
            l = R(18, 60),
            s = R(X + 4, X + 96 - l);
          (isDark ? light : dark).push(
            `M${n(s)} ${n(a)}l${n(l * 0.4)} ${n(R(-2.5, 2.5))} ${n(l * 0.6)} ${n(R(-2, 2))}`,
          );
        }
        for (let i = 0; i < 9; i++) {
          const to = rnd() < 0.5 ? dark : light;
          to.push(`M${n(R(X + 3, X + 96))} ${n(R(Y + 3, Y + 96))}h.1`);
        }
      }
      if (kind === "moss") {
        const k = 12;
        for (let i = 0; i < k; i++) {
          const a = n(X + 4 + (i * 92) / (k - 1) + R(-1.5, 1.5)),
            s = n(Y + R(0, 18)),
            l = n(Y + R(80, 100) - s);
          (i % 2 ? dark : light).push(`M${a} ${s}v${l}`);
        }
      }
    }
  const op = { walnut: [0.13, 0.1], slate: [0.1, 0.1], moss: [0.04, 0.045] }[kind],
    w = { walnut: 1.5, slate: 1.7, moss: 2.6 }[kind];
  const lc = kind === "walnut" ? "#5a3a1c" : "#fff";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400" fill="none" stroke-linecap="${kind === "slate" ? "round" : "butt"}" stroke-width="${w}"><path stroke="#1d1108" stroke-opacity="${op[0]}" d="${dark.join("")}"/><path stroke="${lc}" stroke-opacity="${op[1]}" d="${light.join("")}"/></svg>`;
}
// ---- empty states
const L = "#dccbae",
  D = "#836346",
  E = "#5b4330",
  E2 = "#463325";
const at = (t, c, x, y, s, extra = "") =>
  `<g transform="translate(${n(x - s / 2)} ${n(y - (s * 58.8) / 64)})${extra} scale(${+(s / 64).toFixed(3)})">${inner(piece(t, c))}</g>`;
const plank = (x, y, k, s, first = 0) => {
  let l = "",
    d = "";
  for (let i = 0; i < k; i++) {
    const p = `M${x + i * s} ${y}h${s}v12h${-s}z`;
    if ((i + first) % 2) d += p;
    else l += p;
  }
  return `<path fill="${L}" d="${l}"/><path fill="${D}" d="${d}"/><path fill="${E}" d="M${x} ${y + 12}h${k * s}v10h${-k * s}z"/>`;
};
const wrap = (b) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" stroke-linejoin="round">${b}</svg>`;
const scenes = {
  "no-games": wrap(
    `<path fill="${E2}" d="M58 84h204v70H58z"/>${at("knight", "black", 102, 122, 92)}${at("king", "white", 162, 124, 104)}${at("rook", "black", 220, 122, 92)}<path fill="${D}" d="M50 98h220v60a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6z"/><path fill="none" stroke="${E}" stroke-width="2" stroke-linecap="round" d="M62 112c40 5 80-4 122 1 30 3 52 2 74-2M62 128c30-4 70 4 104 1 36-3 62 3 92 0M62 146c50 4 92-3 130 0 26 2 46 1 66-2"/><path fill="#c9a86a" d="M150 98h20v12a3 3 0 0 1-3 3h-14a3 3 0 0 1-3-3z"/>`,
  ),
  "no-rooms": wrap(
    `${plank(40, 140, 8, 30)}${at("king", "white", 86, 140.5, 104)}${at("pawn", "white", 142, 140.5, 76)}<g transform="translate(182 44.500) scale(1.625)" fill="none" stroke="#a08a6a" stroke-width="2" stroke-dasharray="4.500 3.800" stroke-linecap="round"><path d="${piece("king", "white").match(/ d="([^"]+)"/)[1]}"/></g>`,
  ),
  "not-found": wrap(
    `${plank(40, 140, 8, 30)}${at("pawn", "white", 70, 140.5, 76)}${at("pawn", "white", 252, 140.5, 76)}<g transform="translate(212 60.500) rotate(90) scale(1.500)">${inner(piece("king", "black"))}</g>`,
  ),
  offline: wrap(
    `<g transform="rotate(-5 60 150)">${plank(30, 140, 4, 28)}${at("king", "white", 86, 140.5, 96)}</g><g transform="rotate(5 260 150)">${plank(178, 140, 4, 28, 1)}${at("king", "black", 234, 140.5, 96)}</g><path fill="none" stroke="#a08a6a" stroke-width="3" stroke-linecap="round" d="M160 66v12M150 88l-9-5M170 88l9-5"/>`,
  ),
};
// ---- backdrop: receding chequer, used as a CSS mask so it takes any theme colour
function backdrop() {
  const W = 1200,
    H = 420,
    hz = -40,
    cols = 22;
  let d = "";
  const y = (i) => H - (H - hz) * (1 - 1 / (1 + i * 0.16)),
    sc = (i) => 1 / (1 + i * 0.16);
  for (let r = 0; r < 16; r++)
    for (let c = -cols; c < cols; c++)
      if ((r + c) & 1) {
        const px = (k, i) => W / 2 + k * 128 * sc(i);
        const p = [
          [px(c, r), y(r)],
          [px(c + 1, r), y(r)],
          [px(c + 1, r + 1), y(r + 1)],
          [px(c, r + 1), y(r + 1)],
        ];
        if (p.every((q) => q[0] < 0) || p.every((q) => q[0] > W)) continue;
        d += `M${p.map((q) => q.map((v) => Math.round(v)).join(" ")).join("L")}Z`;
      }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="f" x1="0" x2="0" y1="1" y2="0"><stop stop-color="#fff"/><stop offset=".85" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><path fill="url(#f)" d="M0 0h${W}v${H}H0z"/></mask></defs><path mask="url(#m)" d="${d}"/></svg>`;
}

// ---- logo: a knight whose neck draws the S
const LOGO =
  "M36.500 5.500C38 7.600 38.900 9.600 39.300 11.800C47.200 14.600 51.400 20.400 51.400 27.200L42.600 28.600C41.600 24 38.400 21.600 34.200 21.600C31.400 21.600 29.400 22.600 28.900 24.400C28.300 26.800 30.200 28.400 35 30.200C45.800 34.200 51.600 37.400 51.600 46C51.600 47.800 51.300 49.400 50.700 51L52.600 51C53.600 51 54 51.500 54 52.400L54 57C54 57.900 53.500 58.400 52.600 58.400L13.400 58.400C12.500 58.400 12 57.900 12 57L12 52.400C12 51.500 12.400 51 13.400 51L35 51C39.400 51 41.400 49.600 41.400 47C41.400 44 38.400 42.600 31.600 40.200C27.400 38.700 24 37 21.900 34.600C19.600 36.300 17.200 37.300 14.800 37.300C12.600 37.300 11.200 36 10.400 34.200C9.600 32.200 10.200 30.200 11.600 28.200C14.200 24.600 16.400 22.400 17.600 19.400C19.200 15.400 22.400 12.600 26.800 11.600C29.400 8.800 32.600 6.600 36.500 5.500Z";
const EYE_HOLE = "M24 18.6a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0Z";
const mark = (attrs) => `<path ${attrs} fill-rule="evenodd" d="${LOGO}${EYE_HOLE}"/>`;
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 3 48 58" width="96" height="116">${mark('fill="currentColor"')}</svg>`;
const tile = (radius) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512"><rect width="64" height="64" rx="${radius}" fill="#80a95c"/><svg x="8" y="5.500" width="48" height="53" viewBox="8 3 48 58">${mark('fill="#17170f"')}</svg></svg>`;

// ---- write
const shrink = (svg) => svg.replace(/(\.\d*?[1-9])0+(?=\D|$)/g, "$1").replace(/\.0+(?=\D|$)/g, "");
function write(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

for (const type of types) {
  write(`public/pieces/club/${type}-w.svg`, shrink(piece(type, "white")));
  write(`public/pieces/club/${type}-b.svg`, shrink(piece(type, "black")));
}
for (const kind of ["walnut", "slate", "moss"])
  write(`public/boards/${kind}.svg`, shrink(texture(kind)));
for (const name in scenes) write(`public/art/${name}.svg`, shrink(scenes[name]));
write("public/art/backdrop.svg", shrink(backdrop()));
write("public/brand/logo-mark.svg", shrink(logo));
write("src/app/icon.svg", shrink(tile(14)));

// sharp ships with Next.js.
const sharp = createRequire(import.meta.url)("sharp");
const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
write("src/app/apple-icon.png", await png(tile(0), 180));

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(tile(size === 16 ? 10 : 14), size)));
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
