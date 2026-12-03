// Lovecraft easter eggs on the globe.

// R'lyeh, where Cthulhu lies dreaming (Lovecraft, "The Call of Cthulhu", 1928): 47°9′S 126°43′W.
export const RLYEH = { lat: -(47 + 9 / 60), lng: -(126 + 43 / 60) };

// A tapering tentacle: a cubic Bézier centreline thickened to width w at the root, narrowing to a point.
function tentacle([x0, y0], [x1, y1], [x2, y2], [x3, y3], w) {
  const pt = (t) => {
    const u = 1 - t;
    return [
      u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
    ];
  };
  const left = [];
  const right = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const [x, y] = pt(t);
    const [nx, ny] = pt(Math.min(1, t + 0.01));
    const [px, py] = pt(Math.max(0, t - 0.01));
    const len = Math.hypot(nx - px, ny - py) || 1;
    const half = (w / 2) * (1 - 0.9 * t);
    const ox = (-(ny - py) / len) * half;
    const oy = ((nx - px) / len) * half;
    left.push(`${(x + ox).toFixed(1)} ${(y + oy).toFixed(1)}`);
    right.unshift(`${(x - ox).toFixed(1)} ${(y - oy).toFixed(1)}`);
  }
  return `M${left.join(' L')} L${right.join(' L')} Z`;
}

const TENTACLES = [
  tentacle([33, 54], [22, 66], [30, 80], [18, 94], 6),
  tentacle([39, 56], [34, 72], [42, 86], [32, 104], 7),
  tentacle([45, 57], [44, 76], [52, 90], [44, 112], 7.5),
  tentacle([50, 57], [50, 74], [44, 90], [52, 114], 8),
  tentacle([55, 57], [56, 76], [48, 90], [57, 112], 7.5),
  tentacle([61, 56], [66, 72], [58, 86], [68, 104], 7),
  tentacle([67, 54], [78, 66], [70, 80], [82, 94], 6),
];

export const CTHULHU_SVG = `
<svg viewBox="0 0 100 118" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="rl-skin" cx="45%" cy="28%" r="70%">
      <stop offset="0" stop-color="#456f5c"/>
      <stop offset="0.55" stop-color="#20402f"/>
      <stop offset="1" stop-color="#0a1913"/>
    </radialGradient>
    <linearGradient id="rl-tent" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#21402f"/>
      <stop offset="1" stop-color="#0d1f17"/>
    </linearGradient>
    <filter id="rl-glow" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="1.4" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g fill="#10241a" stroke="#1d3a2b" stroke-width="0.8">
    <path d="M26 36 L6 8 L9 22 L1 21 L10 32 L3 36 L16 42 L12 47 L24 46 Z"/>
    <path d="M74 36 L94 8 L91 22 L99 21 L90 32 L97 36 L84 42 L88 47 L76 46 Z"/>
    <path d="M26 36 L10 32 M24 40 L16 42" fill="none"/>
    <path d="M74 36 L90 32 M76 40 L84 42" fill="none"/>
  </g>
  <path d="M25 48 C17 22, 32 2, 51 3 C71 4, 85 22, 76 48 C74 55, 68 58, 62 58 L38 58 C32 58, 27 55, 25 48 Z" fill="url(#rl-skin)"/>
  <path d="M38 12 C42 18, 42 26, 40 32 M58 10 C56 18, 57 25, 60 31 M48 7 C50 14, 49 20, 50 26" stroke="#0e2018" stroke-width="1.2" fill="none" opacity="0.7"/>
  <g class="rl-tentacles" fill="url(#rl-tent)" stroke="#0a1711" stroke-width="0.5">
    ${TENTACLES.map((d, i) => `<path class="t${i + 1}" d="${d}"/>`).join('')}
  </g>
  <path d="M29 36 L45 43 M71 36 L55 43" stroke="#06110c" stroke-width="3" stroke-linecap="round"/>
  <g class="rl-eyes" filter="url(#rl-glow)" fill="#d8ff6e">
    <ellipse cx="39" cy="45" rx="5" ry="1.9" transform="rotate(22 39 45)"/>
    <ellipse cx="61" cy="45" rx="5" ry="1.9" transform="rotate(-22 61 45)"/>
  </g></g>
</svg>`;

// Easter egg: the Mountains of Madness ("At the Mountains of Madness", 1936), black peaks that writhe at the
// heart of Antarctica, placed at its Pole of Inaccessibility (82°06′S 54°58′E).
export const MOUNTAINS = { lat: -(82 + 6 / 60), lng: 54 + 58 / 60 };

// Deterministic pseudo-random so the range looks the same on every load.
const rand = (() => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
})();

// One jagged peak: a base from x0 to x1 rising to height h, with a few notches on each flank.
function peak(x0, x1, h, baseY) {
  const top = x0 + (x1 - x0) * (0.4 + rand() * 0.2);
  const pts = [[x0, baseY]];
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    pts.push([x0 + (top - x0) * t + (rand() - 0.5) * 3, baseY - h * t * (0.85 + rand() * 0.3)]);
  }
  pts.push([top, baseY - h]);
  for (let i = 3; i >= 1; i--) {
    const t = i / 4;
    pts.push([x1 - (x1 - top) * t + (rand() - 0.5) * 3, baseY - h * t * (0.85 + rand() * 0.3)]);
  }
  pts.push([x1, baseY]);
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
}

const range = (count, minH, maxH, baseY, overlap) => {
  const w = 200 / count;
  return Array.from({ length: count }, (_, i) =>
    peak(i * w - overlap * w, (i + 1) * w + overlap * w, minH + rand() * (maxH - minH), baseY),
  );
};
const BACK = range(9, 26, 54, 92, 0.55);
const FRONT = range(6, 34, 76, 96, 0.5);

// Cyclopean ruins of the Elder Things' city at the foot of the range.
const RUINS = Array.from({ length: 9 }, (_, i) => {
  const w = 6 + rand() * 9;
  const h = 4 + rand() * 12;
  const x = 22 + i * 17 + rand() * 6;
  return `<rect x="${x.toFixed(1)}" y="${(97 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
}).join('');

export const MOUNTAINS_SVG = `
<svg viewBox="0 0 200 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="mm-back" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#26213a"/><stop offset="1" stop-color="#0b0a12"/>
    </linearGradient>
    <linearGradient id="mm-front" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#121018"/><stop offset="1" stop-color="#020203"/>
    </linearGradient>
    <filter id="mm-rim" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="1.2"/>
    </filter>
    <filter id="mm-mist" x="-20%" y="-100%" width="140%" height="300%">
      <feGaussianBlur stdDeviation="4"/>
    </filter>
    <linearGradient id="mm-fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.22" stop-color="#fff"/>
      <stop offset="0.78" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="mm-sink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.8" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="mm-base" maskUnits="userSpaceOnUse" x="-20" y="-40" width="240" height="144"><rect x="-20" y="-40" width="240" height="144" fill="url(#mm-sink)"/></mask>
    <mask id="mm-ends" maskUnits="userSpaceOnUse" x="0" y="-40" width="200" height="160"><rect x="0" y="-40" width="200" height="160" fill="url(#mm-fade)"/></mask>
  </defs>
  <g mask="url(#mm-base)"><g mask="url(#mm-ends)">
  <g class="mm-back" fill="url(#mm-back)">${BACK.map((d) => `<path class="mm-peak" d="${d}"/>`).join('')}</g>
  <g class="mm-rim" fill="none" stroke="#9b7dff" stroke-width="1.4" filter="url(#mm-rim)" opacity="0.55">
    ${FRONT.map((d) => `<path class="mm-peak" d="${d}"/>`).join('')}
  </g>
  <g class="mm-front" fill="url(#mm-front)" stroke="#2c2440" stroke-width="0.6">
    ${FRONT.map((d) => `<path class="mm-peak" d="${d}"/>`).join('')}
  </g>
  <g class="mm-ruins" fill="#07060b" stroke="#3a2f5a" stroke-width="0.5">${RUINS}</g>
  <ellipse class="mm-mist" cx="100" cy="98" rx="96" ry="6" fill="#d9e2f0" opacity="0.55" filter="url(#mm-mist)"/>
  </g></g>
</svg>`;
