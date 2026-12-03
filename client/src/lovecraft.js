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

// Easter egg from "At the Mountains of Madness" (1936): something black and alive squirming at the heart of Antarctica,
// at its Pole of Inaccessibility (82°06′S 54°58′E).
export const FLESH = { lat: -(82 + 6 / 60), lng: 54 + 58 / 60 };

// Deterministic pseudo-random so the shape is the same on every load.
const rand = (() => {
  let s = 11;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
})();

const fmt = (pts) => pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`);

// Smooth curve through points (Catmull-Rom as cubic Béziers); every frame has the same commands, so SMIL can morph.
function smooth(pts, closed) {
  const n = pts.length;
  const at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${fmt([pts[0]])[0]}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${fmt([c1, c2, p2]).join(' ')}`;
  }
  return closed ? `${d} Z` : d;
}

// A lumpy outline around (cx, cy), and a few reshaped versions of it to squirm between.
const lump = (cx, cy, rx, ry, n, wobble, frames) => {
  const base = Array.from({ length: n }, () => 1 - wobble + rand() * wobble);
  return Array.from({ length: frames }, () =>
    smooth(
      base.map((r, i) => {
        const a = (i / n) * Math.PI * 2;
        const k = r * (0.88 + rand() * 0.24);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
      }),
      true,
    ),
  );
};

// A worm-like fold: an open curve that crawls between a few shapes.
const worm = (pts, jitter, frames) =>
  Array.from({ length: frames }, () => smooth(pts.map(([x, y]) => [x + (rand() - 0.5) * jitter, y + (rand() - 0.5) * jitter]), false));

const FRAMES = 4;
const morph = (frames, dur, begin = 0) => {
  const values = [...frames, frames[0]].join(';');
  const times = frames.map((_, i) => (i / frames.length).toFixed(3)).concat('1').join(';');
  const splines = frames.map(() => '0.45 0 0.55 1').join(';');
  return `<animate attributeName="d" dur="${dur}s" begin="${-begin}s" repeatCount="indefinite" calcMode="spline" values="${values}" keyTimes="${times}" keySplines="${splines}"/>`;
};
const shape = (frames, dur, begin, attrs) => `<path d="${frames[0]}" ${attrs}>${morph(frames, dur, begin)}</path>`;

const BODY = lump(70, 55, 60, 44, 14, 0.35, FRAMES);
const CORE = lump(70, 55, 40, 28, 11, 0.4, FRAMES);
const FOLDS = [
  worm([[28, 50], [45, 38], [62, 48], [80, 36], [98, 44]], 10, FRAMES),
  worm([[34, 66], [52, 58], [70, 70], [88, 60], [108, 66]], 10, FRAMES),
  worm([[50, 28], [58, 44], [52, 60], [62, 78]], 9, FRAMES),
  worm([[86, 30], [80, 48], [92, 62], [84, 82]], 9, FRAMES),
  worm([[40, 80], [58, 84], [76, 82], [94, 86]], 8, FRAMES),
];
const SHEEN = [
  worm([[44, 44], [56, 36], [70, 42]], 8, FRAMES),
  worm([[76, 64], [90, 58], [100, 64]], 8, FRAMES),
];

export const FLESH_SVG = `
<svg viewBox="0 0 140 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="fl-body" cx="50%" cy="48%" r="55%">
      <stop offset="0" stop-color="#030102"/>
      <stop offset="0.65" stop-color="#0d0305"/>
      <stop offset="1" stop-color="#2a0a0f" stop-opacity="0.85"/>
    </radialGradient>
    <filter id="fl-writhe" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n">
        <animate attributeName="baseFrequency" dur="9s" repeatCount="indefinite" values="0.03;0.05;0.035;0.03"/>
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/>
      <feGaussianBlur stdDeviation="0.6"/>
    </filter>
    <filter id="fl-feather" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5"/>
    </filter>
    <clipPath id="fl-clip">${shape(BODY, 6.5, 0, '')}</clipPath>
  </defs>
  <g filter="url(#fl-writhe)">
    ${shape(BODY, 6.5, 0, 'fill="#120406" filter="url(#fl-feather)" opacity="0.9"')}
    ${shape(BODY, 6.5, 0, 'fill="url(#fl-body)"')}
    <g clip-path="url(#fl-clip)" fill="none" stroke-linecap="round">
      ${shape(CORE, 5.3, 1.7, 'fill="#000" opacity="0.75" stroke="none"')}
      ${FOLDS.map((f, i) => shape(f, 4 + i * 0.9, i * 1.3, 'stroke="#3a0c12" stroke-width="4.5" opacity="0.85"')).join('')}
      ${FOLDS.map((f, i) => shape(f, 4 + i * 0.9, i * 1.3, 'stroke="#000" stroke-width="1.6" opacity="0.9"')).join('')}
      ${SHEEN.map((f, i) => shape(f, 5 + i, i * 2, 'stroke="#c86b77" stroke-width="1.2" opacity="0.22"')).join('')}
    </g>
  </g>
</svg>`;
