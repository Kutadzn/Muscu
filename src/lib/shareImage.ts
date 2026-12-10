/**
 * Image de fin de seance, a partager ou a garder.
 *
 * Dessinee dans un canvas, sans service externe : l'app fonctionne hors
 * ligne et n'envoie rien. Format portrait 4:5 (1080 x 1350), celui que les
 * stories et les messageries affichent sans rogner.
 */

export interface ShareCardLine {
  name: string;
  detail: string;
  pr: boolean;
}

export interface ShareCardData {
  title: string;
  date: string;
  stats: ReadonlyArray<{ label: string; value: string }>;
  lines: readonly ShareCardLine[];
}

const W = 1080;
const H = 1350;
const PAD = 84;
const DISPLAY = '"Plus Jakarta Sans", system-ui, sans-serif';
const TEXT = 'Inter, system-ui, sans-serif';
const MAX_LINES = 6;

export async function renderShareCard(data: ShareCardData): Promise<Blob> {
  // Les polices sont embarquees : on attend qu'elles soient pretes, sinon le
  // canvas dessine avec la police de secours.
  await document.fonts?.ready;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');

  // Fond
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0B0B0F');
  bg.addColorStop(1, '#16161D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo d'accent en haut a droite
  const halo = ctx.createRadialGradient(W - 120, 120, 0, W - 120, 120, 520);
  halo.addColorStop(0, 'rgba(10,132,255,0.35)');
  halo.addColorStop(1, 'rgba(10,132,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  let y = PAD + 20;

  ctx.fillStyle = '#0A84FF';
  ctx.font = `800 30px ${DISPLAY}`;
  ctx.fillText('MUSCU', PAD, y);
  ctx.fillStyle = '#8E8E93';
  ctx.font = `500 30px ${TEXT}`;
  ctx.textAlign = 'right';
  ctx.fillText(data.date, W - PAD, y);
  ctx.textAlign = 'left';

  y += 110;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 76px ${DISPLAY}`;
  y = wrap(ctx, data.title, PAD, y, W - PAD * 2, 84, 2);

  // Statistiques
  y += 150;
  // Colonnes calees sur la largeur reelle des chiffres : « 12 840 kg »
  // venait buter contre la colonne suivante.
  ctx.font = `800 68px ${DISPLAY}`;
  const widths = data.stats.map((stat) => ctx.measureText(stat.value).width);
  const gap = Math.max(48, (W - PAD * 2 - widths.reduce((a, w) => a + w, 0)) / Math.max(1, data.stats.length - 1));
  let x = PAD;
  data.stats.forEach((stat, i) => {
    if (i > 0) x += widths[i - 1]! + gap;
    ctx.fillStyle = i === 1 ? '#0A84FF' : '#FFFFFF';
    ctx.font = `800 68px ${DISPLAY}`;
    ctx.fillText(stat.value, x, y);
    ctx.fillStyle = '#8E8E93';
    ctx.font = `500 28px ${TEXT}`;
    ctx.fillText(stat.label, x, y + 50);
  });

  // Exercices
  y += 120;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(PAD, y, W - PAD * 2, 2);
  y += 20;

  const shown = data.lines.slice(0, MAX_LINES);
  for (const line of shown) {
    y += 80;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 44px ${DISPLAY}`;
    const nameWidth = W - PAD * 2 - (line.pr ? 110 : 0);
    ctx.fillText(ellipsize(ctx, line.name, nameWidth), PAD, y);
    if (line.pr) drawPrBadge(ctx, W - PAD - 92, y - 34);
    ctx.fillStyle = '#AEAEB2';
    ctx.font = `500 30px ${TEXT}`;
    ctx.fillText(line.detail, PAD, y + 46);
    y += 56;
  }
  const rest = data.lines.length - shown.length;
  if (rest > 0) {
    y += 56;
    ctx.fillStyle = '#8E8E93';
    ctx.font = `500 28px ${TEXT}`;
    ctx.fillText(`+ ${rest} exercice${rest > 1 ? 's' : ''}`, PAD, y);
  }

  ctx.fillStyle = '#48484A';
  ctx.font = `600 26px ${TEXT}`;
  ctx.fillText('Suivi avec Muscu', PAD, H - PAD + 10);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image vide'))), 'image/png'),
  );
}

/** Partage natif quand le telephone le permet, sinon telechargement. */
export async function shareCard(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

function drawPrBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(255,159,10,0.18)';
  roundRect(ctx, x, y, 92, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#FF9F0A';
  ctx.font = `800 26px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText('PR', x + 46, y + 31);
  ctx.textAlign = 'left';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

/** Ecrit sur `maxLines` lignes au plus ; renvoie le y de la derniere ligne. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  max: number,
  lineHeight: number,
  maxLines: number,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i]!;
    if (ctx.measureText(test).width > max && line) {
      lines += 1;
      if (lines === maxLines) {
        ctx.fillText(ellipsize(ctx, `${line} ${words.slice(i).join(' ')}`, max), x, y);
        return y;
      }
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = words[i]!;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, y);
  return y;
}
