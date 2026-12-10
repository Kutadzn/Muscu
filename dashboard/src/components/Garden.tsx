import { useEffect, useRef } from 'react';

/**
 * Le decor : un jardin a l'heure doree, peint en trois plans de profondeur.
 * Le plan lointain est tres flou, le proche presque net : c'est la
 * profondeur de champ d'un objectif, pas un flou de decoration.
 *
 * Chaque plan est un <canvas> a demi-resolution (il est flou de toute facon)
 * floute en CSS, ce qui marche partout, Safari compris. Les fleurs derivent
 * lentement ; rien ne bouge si le systeme demande moins d'animations.
 */

type Layer = 'far' | 'mid' | 'near';

interface Flower {
  layer: Layer;
  x: number; // fraction de la largeur
  y: number; // fraction de la hauteur
  r: number; // rayon en px (a l'echelle 1)
  rot: number;
  petals: number;
  color: string;
  heart: string;
  sway: number; // amplitude de derive en px
  speed: number;
  phase: number;
}

const DAY = {
  petals: ['#FFF4DC', '#FFEFC9', '#FFFFFF', '#F4A9CB', '#B597F0', '#8FA6FF', '#F08FB0'],
  heart: '#E59A2F',
  grass: ['#6E8F3A', '#86A84A', '#5C7F31'],
};
const DUSK = {
  petals: ['#C9CCE8', '#B8BEE6', '#DADCF2', '#B79AD8', '#8F9CE8', '#7C8EE0', '#D59AB8'],
  heart: '#C98A3A',
  grass: ['#26384A', '#2F4558', '#1E2E3E'],
};

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** La composition est fixe : meme jardin a chaque visite. */
function compose(): Flower[] {
  const rand = seeded(7);
  const out: Flower[] = [];
  const add = (layer: Layer, n: number, rMin: number, rMax: number, xMin: number, xMax: number) => {
    for (let i = 0; i < n; i++) {
      out.push({
        layer,
        x: xMin + rand() * (xMax - xMin),
        y: 0.05 + rand() * 0.95,
        r: rMin + rand() * (rMax - rMin),
        rot: rand() * Math.PI * 2,
        petals: rand() < 0.75 ? 5 : 6,
        color: '',
        heart: '',
        sway: 6 + rand() * 14,
        speed: 0.05 + rand() * 0.08,
        phase: rand() * Math.PI * 2,
      });
      out[out.length - 1]!.color = String(Math.floor(rand() * 7));
    }
  };
  add('far', 34, 50, 120, 0, 1);
  add('mid', 18, 36, 70, 0.1, 1);
  // Le premier plan, presque net, se concentre a droite : la gauche reste
  // calme derriere la navigation et les titres, comme sur l'image de reference.
  add('near', 9, 32, 56, 0.55, 1);
  return out;
}

const FLOWERS = compose();

function drawFlower(ctx: CanvasRenderingContext2D, f: Flower, x: number, y: number, palette: typeof DAY) {
  const color = palette.petals[Number(f.color)] ?? palette.petals[0]!;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f.rot);
  for (let i = 0; i < f.petals; i++) {
    ctx.rotate((Math.PI * 2) / f.petals);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(f.r * 0.55, -f.r * 0.45, f.r * 1.05, -f.r * 0.25, f.r, 0);
    ctx.bezierCurveTo(f.r * 1.05, f.r * 0.25, f.r * 0.55, f.r * 0.45, 0, 0);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.92;
    ctx.fill();
    // Nervure centrale, a peine marquee : la fleur se lit de pres.
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#7A5A2A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(f.r * 0.15, 0);
    ctx.lineTo(f.r * 0.8, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.heart;
  ctx.beginPath();
  ctx.arc(0, 0, f.r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGrass(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, palette: typeof DAY) {
  const rand = seeded(11);
  for (let i = 0; i < 70; i++) {
    const x = rand() * w;
    const len = 30 + rand() * 70;
    const lean = (rand() - 0.5) * 40 + Math.sin(t * 0.6 + i) * 4;
    ctx.strokeStyle = palette.grass[i % 3]!;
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

export function Garden({ dark }: { dark: boolean }) {
  const refs = {
    far: useRef<HTMLCanvasElement>(null),
    mid: useRef<HTMLCanvasElement>(null),
    near: useRef<HTMLCanvasElement>(null),
  };

  useEffect(() => {
    const palette = dark ? DUSK : DAY;
    const SCALE = 0.5;
    const canvases = (['far', 'mid', 'near'] as const).map((k) => [k, refs[k].current] as const);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;

    const size = () => {
      for (const [, c] of canvases) {
        if (!c) continue;
        c.width = Math.ceil(window.innerWidth * SCALE);
        c.height = Math.ceil(window.innerHeight * SCALE);
      }
    };

    const paint = (t: number) => {
      for (const [layer, c] of canvases) {
        const ctx = c?.getContext('2d');
        if (!c || !ctx) continue;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        const w = c.width / SCALE;
        const h = c.height / SCALE;
        for (const f of FLOWERS) {
          if (f.layer !== layer) continue;
          const dx = Math.sin(t * f.speed + f.phase) * f.sway;
          const dy = Math.cos(t * f.speed * 0.7 + f.phase) * f.sway * 0.5;
          drawFlower(ctx, f, f.x * w + dx, f.y * h + dy, palette);
        }
        if (layer === 'near') drawGrass(ctx, w, h, t, palette);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    };

    // 24 images/s suffisent pour une derive aussi lente, et l'onglet cache ne peint rien.
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 24 || document.hidden) return;
      last = now;
      paint(now / 1000);
    };

    size();
    paint(0);
    const onResize = () => {
      size();
      paint(last / 1000);
    };
    window.addEventListener('resize', onResize);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark]);

  return (
    <div aria-hidden className="garden pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <canvas ref={refs.far} className="garden-layer garden-far" />
      <canvas ref={refs.mid} className="garden-layer garden-mid" />
      <canvas ref={refs.near} className="garden-layer garden-near" />
      <div className="garden-light" />
      <div className="garden-screen" />
    </div>
  );
}
