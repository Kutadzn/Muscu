/**
 * Les fonds d'ecran : une scene = un ciel (degrade) + des elements peints
 * en trois plans de profondeur (loin tres flou, milieu, pres presque net).
 * Meme principe pour toutes : une photo prise a travers une vitre, avec une
 * faible profondeur de champ. Chaque scene a sa version jour et sa version nuit.
 */

export type Layer = 'far' | 'mid' | 'near';

export interface Item {
  layer: Layer;
  x: number;
  y: number;
  r: number;
  rot: number;
  kind: number;
  tone: number;
  sway: number;
  speed: number;
  phase: number;
  /** Chute (fraction de hauteur par seconde) : petales, neige. 0 = derive sur place. */
  fall: number;
}

export interface Palette {
  /** Ciel : lumiere (haut gauche), haut, milieu, bas, reflet (droite). */
  sky: [string, string, string, string, string];
  tones: string[];
  accent: string;
  ground: string[];
  light: string;
}

export interface Scene {
  id: string;
  name: string;
  day: Palette;
  night: Palette;
  compose: (rand: () => number) => Item[];
  draw: (ctx: CanvasRenderingContext2D, it: Item, x: number, y: number, p: Palette, t: number) => void;
  ground?: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, p: Palette) => void;
}

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function spread(
  rand: () => number,
  layer: Layer,
  n: number,
  rMin: number,
  rMax: number,
  o: { xMin?: number; xMax?: number; yMin?: number; yMax?: number; tones: number; kinds?: number; fall?: number } ,
): Item[] {
  return Array.from({ length: n }, () => ({
    layer,
    x: (o.xMin ?? 0) + rand() * ((o.xMax ?? 1) - (o.xMin ?? 0)),
    y: (o.yMin ?? 0.05) + rand() * ((o.yMax ?? 1) - (o.yMin ?? 0.05)),
    r: rMin + rand() * (rMax - rMin),
    rot: rand() * Math.PI * 2,
    kind: Math.floor(rand() * (o.kinds ?? 1)),
    tone: Math.floor(rand() * o.tones),
    sway: 6 + rand() * 14,
    speed: 0.05 + rand() * 0.08,
    phase: rand() * Math.PI * 2,
    fall: o.fall ? o.fall * (0.6 + rand() * 0.8) : 0,
  }));
}

/* ------------------------------------------------------------ formes --- */

function petalFlower(ctx: CanvasRenderingContext2D, r: number, petals: number, color: string, heart: string, rot: number) {
  ctx.rotate(rot);
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.55, -r * 0.45, r * 1.05, -r * 0.25, r, 0);
    ctx.bezierCurveTo(r * 1.05, r * 0.25, r * 0.55, r * 0.45, 0, 0);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#7A5A2A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r * 0.15, 0);
    ctx.lineTo(r * 0.8, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function bokeh(ctx: CanvasRenderingContext2D, r: number, color: string, alpha = 0.75) {
  const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(0.78, color);
  g.addColorStop(1, 'transparent');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function leaf(ctx: CanvasRenderingContext2D, r: number, color: string, rot: number) {
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.quadraticCurveTo(0, -r * 0.62, r, 0);
  ctx.quadraticCurveTo(0, r * 0.62, -r, 0);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = '#1f3a16';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, 0);
  ctx.lineTo(r * 0.9, 0);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function grass(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, colors: string[], n = 70, tall = 70) {
  const rand = seeded(11);
  for (let i = 0; i < n; i++) {
    const x = rand() * w;
    const len = 30 + rand() * tall;
    const lean = (rand() - 0.5) * 40 + Math.sin(t * 0.6 + i) * 4;
    ctx.strokeStyle = colors[i % colors.length]!;
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.lineWidth = 2 + rand() * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, h + 4);
    ctx.quadraticCurveTo(x + lean * 0.3, h - len * 0.6, x + lean, h - len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------ scenes --- */

const jardin: Scene = {
  id: 'jardin',
  name: 'Jardin',
  day: {
    sky: ['#f5c96a', '#ead9a8', '#9dbba5', '#5f8f55', '#8ea3cf'],
    tones: ['#FFF4DC', '#FFEFC9', '#FFFFFF', '#F4A9CB', '#B597F0', '#8FA6FF', '#F08FB0'],
    accent: '#E59A2F',
    ground: ['#6E8F3A', '#86A84A', '#5C7F31'],
    light: 'rgb(255 236 190 / 0.55)',
  },
  night: {
    sky: ['#3a3f78', '#232a52', '#1b2f45', '#13283a', '#2a2550'],
    tones: ['#C9CCE8', '#B8BEE6', '#DADCF2', '#B79AD8', '#8F9CE8', '#7C8EE0', '#D59AB8'],
    accent: '#C98A3A',
    ground: ['#26384A', '#2F4558', '#1E2E3E'],
    light: 'rgb(190 200 255 / 0.25)',
  },
  compose: (rand) => [
    ...spread(rand, 'far', 34, 50, 120, { tones: 7, kinds: 4 }),
    ...spread(rand, 'mid', 18, 36, 70, { xMin: 0.1, tones: 7, kinds: 4 }),
    // Le premier plan, presque net, a droite : la gauche reste calme derriere la navigation.
    ...spread(rand, 'near', 9, 32, 56, { xMin: 0.55, tones: 7, kinds: 4 }),
  ],
  draw: (ctx, it, x, y, p) => {
    ctx.save();
    ctx.translate(x, y);
    petalFlower(ctx, it.r, it.kind < 3 ? 5 : 6, p.tones[it.tone]!, p.accent, it.rot);
    ctx.restore();
  },
  ground: (ctx, w, h, t, p) => grass(ctx, w, h, t, p.ground),
};

const lavande: Scene = {
  id: 'lavande',
  name: 'Lavande',
  day: {
    sky: ['#ffd08a', '#f3c6b8', '#b9a6d6', '#7d6aa8', '#f0a6a0'],
    tones: ['#9C7BD6', '#B597F0', '#8466C4', '#C9B2F2', '#A48AE0'],
    accent: '#6E5A9E',
    ground: ['#6F7F4A', '#86935A', '#5A6B3C'],
    light: 'rgb(255 220 180 / 0.55)',
  },
  night: {
    sky: ['#5a3f7a', '#2c2450', '#2a2147', '#191633', '#3d2a5c'],
    tones: ['#8C76C8', '#A08AE0', '#7A64B8', '#B9A6E8', '#9480D6'],
    accent: '#4E3F7A',
    ground: ['#2A2C48', '#34365A', '#22243C'],
    light: 'rgb(210 190 255 / 0.25)',
  },
  compose: (rand) => [
    ...spread(rand, 'far', 46, 16, 34, { yMin: 0.35, tones: 5 }),
    ...spread(rand, 'mid', 30, 14, 26, { yMin: 0.45, tones: 5 }),
    ...spread(rand, 'near', 14, 12, 22, { xMin: 0.5, yMin: 0.55, tones: 5 }),
  ],
  // Un epi : une tige et des grains en grappe qui s'affinent vers le haut.
  draw: (ctx, it, x, y, p) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(it.rot) * 0.18);
    const len = it.r * 5;
    ctx.strokeStyle = p.ground[0]!;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(1.5, it.r * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, len * 0.4);
    ctx.lineTo(0, len * 1.6);
    ctx.stroke();
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      const gy = len * 0.4 - k * len;
      const gr = it.r * (0.38 - k * 0.2);
      ctx.fillStyle = p.tones[(it.tone + i) % p.tones.length]!;
      ctx.beginPath();
      ctx.ellipse(-gr * 0.7, gy, gr, gr * 1.3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(gr * 0.7, gy - gr * 0.5, gr, gr * 1.3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
  ground: (ctx, w, h, t, p) => grass(ctx, w, h, t, p.ground, 90, 120),
};

const ocean: Scene = {
  id: 'ocean',
  name: 'Océan',
  day: {
    sky: ['#ffe2a8', '#bfe3ee', '#6fb8cf', '#1f7f9c', '#9fd1e8'],
    tones: ['#FFFFFF', '#FFF6D8', '#D8F3FF', '#BDEBFA', '#FFE9B0'],
    accent: '#FFFFFF',
    ground: ['#2a8fb0', '#1f7a99', '#3aa3c2'],
    light: 'rgb(255 245 210 / 0.6)',
  },
  night: {
    sky: ['#2c4a7a', '#14264a', '#0f2a44', '#08182c', '#223a66'],
    tones: ['#DDE8FF', '#C8D8FF', '#FFFFFF', '#B9CCF5', '#F1E6C8'],
    accent: '#DDE8FF',
    ground: ['#12385a', '#0d2c48', '#184466'],
    light: 'rgb(200 215 255 / 0.3)',
  },
  // Des reflets de soleil sur l'eau : des cercles de lumiere floue, plus serres vers l'horizon.
  compose: (rand) => [
    ...spread(rand, 'far', 40, 30, 90, { yMin: 0.3, tones: 5 }),
    ...spread(rand, 'mid', 26, 14, 40, { yMin: 0.45, tones: 5 }),
    ...spread(rand, 'near', 10, 18, 36, { xMin: 0.5, yMin: 0.55, tones: 5 }),
  ],
  draw: (ctx, it, x, y, p, t) => {
    ctx.save();
    ctx.translate(x, y);
    bokeh(ctx, it.r, p.tones[it.tone]!, 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.8 + it.phase)));
    ctx.restore();
  },
  ground: (ctx, w, h, t, p) => {
    for (let i = 0; i < 9; i++) {
      const y = h * (0.62 + i * 0.045);
      ctx.strokeStyle = p.ground[i % 3]!;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 6 + i * 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const yy = y + Math.sin(x / (120 + i * 30) + t * 0.5 + i) * (6 + i * 2);
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};

const cerisiers: Scene = {
  id: 'cerisiers',
  name: 'Cerisiers',
  day: {
    sky: ['#ffe0c4', '#fbe1e6', '#e9c1d0', '#b6889f', '#c6c3ee'],
    tones: ['#FFD6E2', '#FFC2D4', '#FFFFFF', '#F7A8C0', '#FFE4EC'],
    accent: '#D9537A',
    ground: ['#7A5A64', '#8E6A74', '#5E4450'],
    light: 'rgb(255 228 210 / 0.55)',
  },
  night: {
    sky: ['#5a3c66', '#2e2248', '#33264a', '#1d1630', '#40305e'],
    tones: ['#E7B8CF', '#D9A4C0', '#F2D8E6', '#C98FB0', '#EBC6D8'],
    accent: '#A8476E',
    ground: ['#2E2238', '#3A2C46', '#241B2E'],
    light: 'rgb(240 200 230 / 0.22)',
  },
  compose: (rand) => [
    ...spread(rand, 'far', 38, 34, 80, { tones: 5 }),
    ...spread(rand, 'mid', 20, 20, 40, { xMin: 0.1, tones: 5 }),
    // Des petales qui tombent au premier plan.
    ...spread(rand, 'near', 22, 8, 14, { xMin: 0.35, tones: 5, kinds: 2, fall: 0.018 }),
  ],
  draw: (ctx, it, x, y, p, t) => {
    ctx.save();
    ctx.translate(x, y);
    if (it.layer === 'near') {
      ctx.rotate(it.rot + t * 0.6);
      ctx.fillStyle = p.tones[it.tone]!;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, it.r, it.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else petalFlower(ctx, it.r, 5, p.tones[it.tone]!, p.accent, it.rot);
    ctx.restore();
  },
};

const foret: Scene = {
  id: 'foret',
  name: 'Forêt',
  day: {
    sky: ['#fff0b0', '#d8e8b0', '#8fbf7a', '#3f6f3a', '#b8d8a0'],
    tones: ['#6FAF4A', '#8CCB5E', '#4F8F3A', '#A8D878', '#5E9E44'],
    accent: '#FFF1B8',
    ground: ['#3E6B2C', '#4F7F38', '#2F5A22'],
    light: 'rgb(255 245 190 / 0.6)',
  },
  night: {
    sky: ['#2f4a46', '#16302c', '#183a30', '#0c221c', '#25403a'],
    tones: ['#3F6F52', '#4F8262', '#335E46', '#5E9474', '#466F58'],
    accent: '#D8E6A8',
    ground: ['#163026', '#1E3B2E', '#10251C'],
    light: 'rgb(200 240 210 / 0.2)',
  },
  compose: (rand) => [
    ...spread(rand, 'far', 44, 40, 100, { tones: 5 }),
    ...spread(rand, 'mid', 22, 28, 54, { tones: 5 }),
    ...spread(rand, 'near', 10, 30, 52, { xMin: 0.55, tones: 5 }),
    // Des eclats de lumiere entre les feuilles.
    ...spread(rand, 'far', 14, 20, 46, { yMax: 0.6, tones: 1, kinds: 1 }).map((i) => ({ ...i, kind: 9 })),
  ],
  draw: (ctx, it, x, y, p) => {
    ctx.save();
    ctx.translate(x, y);
    if (it.kind === 9) bokeh(ctx, it.r, p.accent, 0.55);
    else leaf(ctx, it.r, p.tones[it.tone]!, it.rot);
    ctx.restore();
  },
  ground: (ctx, w, h, t, p) => grass(ctx, w, h, t, p.ground, 60, 90),
};

const dunes: Scene = {
  id: 'dunes',
  name: 'Dunes',
  day: {
    sky: ['#ffd27a', '#f6d7a8', '#e8b07a', '#b8703e', '#f0b48a'],
    tones: ['#FFF1C8', '#FFE2A0', '#FFFFFF', '#FFD08A'],
    accent: '#C77A3E',
    ground: ['#E2A266', '#D08A50', '#C27A44', '#B06A38'],
    light: 'rgb(255 230 170 / 0.6)',
  },
  night: {
    sky: ['#4a3c6e', '#1e1d3e', '#2a2444', '#151428', '#3a2f58'],
    tones: ['#FFFFFF', '#DDE4FF', '#FFF4D8', '#C8D2FF'],
    accent: '#7A5C8C',
    ground: ['#4A3A5E', '#3E3150', '#332845', '#2A213A'],
    light: 'rgb(200 200 255 / 0.2)',
  },
  // Le jour : des grains de lumiere chaude. La nuit : des etoiles.
  compose: (rand) => [
    ...spread(rand, 'far', 50, 6, 26, { yMax: 0.55, tones: 4 }),
    ...spread(rand, 'mid', 20, 4, 12, { yMax: 0.5, tones: 4 }),
  ],
  draw: (ctx, it, x, y, p, t) => {
    ctx.save();
    ctx.translate(x, y);
    bokeh(ctx, it.r, p.tones[it.tone]!, 0.4 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.7 + it.phase)));
    ctx.restore();
  },
  ground: (ctx, w, h, t, p) => {
    p.ground.forEach((c, i) => {
      const base = h * (0.6 + i * 0.1);
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) {
        const yy = base - Math.sin(x / (260 - i * 30) + i * 1.7 + t * 0.03) * (40 - i * 6) - Math.sin(x / 90 + i) * 6;
        ctx.lineTo(x, yy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  },
};

const neige: Scene = {
  id: 'neige',
  name: 'Neige',
  day: {
    sky: ['#fff1d6', '#e6eef8', '#c4d6ea', '#8fa8c8', '#dce4f6'],
    tones: ['#FFFFFF', '#F4F8FF', '#E6EEFA'],
    accent: '#FFFFFF',
    ground: ['#DCE6F2', '#C8D6E8', '#EEF3FA'],
    light: 'rgb(255 240 215 / 0.55)',
  },
  night: {
    sky: ['#3a4a78', '#1c2848', '#22304e', '#121a30', '#2e3a62'],
    tones: ['#F4F8FF', '#DCE6FF', '#FFFFFF'],
    accent: '#FFFFFF',
    ground: ['#2A3756', '#33426A', '#202C48'],
    light: 'rgb(200 215 255 / 0.25)',
  },
  compose: (rand) => [
    ...spread(rand, 'far', 60, 8, 24, { tones: 3, fall: 0.006 }),
    ...spread(rand, 'mid', 40, 5, 12, { tones: 3, fall: 0.012 }),
    ...spread(rand, 'near', 18, 5, 9, { xMin: 0.3, tones: 3, fall: 0.022 }),
  ],
  draw: (ctx, it, x, y, p) => {
    ctx.save();
    ctx.translate(x, y);
    bokeh(ctx, it.r, p.tones[it.tone]!, it.layer === 'near' ? 0.95 : 0.7);
    ctx.restore();
  },
  ground: (ctx, w, h, _t, p) => {
    p.ground.forEach((c, i) => {
      const base = h * (0.8 + i * 0.07);
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 24) ctx.lineTo(x, base - Math.sin(x / (300 - i * 60) + i * 2) * 26);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  },
};

const aurore: Scene = {
  id: 'aurore',
  name: 'Aurore',
  day: {
    sky: ['#ffd8b0', '#d8f0e8', '#9ad8d0', '#5a9cb8', '#c8b8f0'],
    tones: ['#7FE0C0', '#A8F0D8', '#B8A8F0', '#8FD0F0'],
    accent: '#FFFFFF',
    ground: ['#3E6A7A', '#2E5868', '#4E7A88'],
    light: 'rgb(255 235 210 / 0.5)',
  },
  night: {
    sky: ['#1f5a5a', '#0e1e38', '#102a3a', '#060e1e', '#2a1f58'],
    tones: ['#4FE0A8', '#7AF0C8', '#8F7AF0', '#4FB8E8'],
    accent: '#FFFFFF',
    ground: ['#0E1A2C', '#132238', '#0A1424'],
    light: 'rgb(120 255 200 / 0.18)',
  },
  // Des voiles de lumiere qui ondulent, et quelques etoiles.
  compose: (rand) => [
    ...spread(rand, 'far', 7, 200, 320, { yMin: 0.05, yMax: 0.45, tones: 4 }),
    ...spread(rand, 'mid', 30, 2, 5, { yMax: 0.6, tones: 1 }).map((i) => ({ ...i, kind: 9 })),
  ],
  draw: (ctx, it, x, y, p, t) => {
    ctx.save();
    ctx.translate(x, y);
    if (it.kind === 9) bokeh(ctx, it.r, p.accent, 0.8);
    else {
      ctx.rotate(-0.25 + Math.sin(it.rot) * 0.2);
      const g = ctx.createLinearGradient(0, -it.r * 0.5, 0, it.r * 0.5);
      g.addColorStop(0, 'transparent');
      g.addColorStop(0.5, p.tones[it.tone]!);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let k = -1; k <= 1.001; k += 0.1) {
        const xx = k * it.r * 1.6;
        const yy = Math.sin(k * 3 + t * 0.25 + it.phase) * it.r * 0.12 - it.r * 0.3;
        if (k === -1) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      for (let k = 1; k >= -1.001; k -= 0.1) {
        const xx = k * it.r * 1.6;
        const yy = Math.sin(k * 3 + t * 0.25 + it.phase) * it.r * 0.12 + it.r * 0.3;
        ctx.lineTo(xx, yy);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
  ground: (ctx, w, h, _t, p) => {
    p.ground.forEach((c, i) => {
      const base = h * (0.78 + i * 0.08);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 30) ctx.lineTo(x, base - Math.abs(Math.sin(x / (180 + i * 50) + i)) * (90 - i * 20));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
  },
};

const uni: Scene = {
  id: 'uni',
  name: 'Uni',
  day: { ...jardin.day, sky: ['#f1e4c8', '#efe9dc', '#d7dccd', '#b9c4b0', '#d6d8e6'] },
  night: { ...jardin.night, sky: ['#2c2f4a', '#1c2036', '#1a2232', '#121826', '#241f3a'] },
  compose: () => [],
  draw: () => undefined,
};

export const SCENES: Scene[] = [jardin, lavande, cerisiers, foret, ocean, dunes, neige, aurore, uni];
export const sceneById = (id: string) => SCENES.find((s) => s.id === id) ?? jardin;

const cache = new Map<string, Item[]>();
export function itemsOf(scene: Scene): Item[] {
  let items = cache.get(scene.id);
  if (!items) {
    items = scene.compose(seeded(7));
    cache.set(scene.id, items);
  }
  return items;
}

/** Peint un plan de la scene. `w`/`h` en pixels CSS ; `t` en secondes. */
export function paintLayer(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  layer: Layer,
  w: number,
  h: number,
  t: number,
  p: Palette,
) {
  for (const it of itemsOf(scene)) {
    if (it.layer !== layer) continue;
    const dx = Math.sin(t * it.speed + it.phase) * it.sway;
    const dy = Math.cos(t * it.speed * 0.7 + it.phase) * it.sway * 0.5;
    // Les elements qui tombent font le tour de l'ecran, du haut vers le bas.
    const y = it.fall ? (((it.y + t * it.fall) % 1.1) + 1.1) % 1.1 - 0.05 : it.y;
    scene.draw(ctx, it, it.x * w + dx, y * h + dy, p, t);
  }
  if (layer === 'near') scene.ground?.(ctx, w, h, t, p);
}

export function skyGradient(p: Palette): string {
  return [
    `radial-gradient(70% 60% at 8% 0%, ${p.sky[0]} 0%, transparent 70%)`,
    `radial-gradient(60% 70% at 100% 30%, ${p.sky[4]} 0%, transparent 70%)`,
    `linear-gradient(175deg, ${p.sky[1]} 0%, ${p.sky[2]} 55%, ${p.sky[3]} 100%)`,
  ].join(', ');
}
