import { Check, Download, ImagePlus, LogOut, Monitor, Moon, RefreshCw, Sun, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { shrinkPhoto } from '~/scenes/photo';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { useData, useDash } from '~/data/DataProvider';
import { exportMeals, exportWeights, exportWorkouts } from '~/data/exportCsv';
import { cx } from '~/lib';
import { usePrefs, type Theme } from '~/prefs';
import { paintLayer, SCENES, skyGradient, type Scene } from '~/scenes/scenes';
import { TEXTURES } from '~/scenes/textures';

const THEMES: Array<{ value: Theme; label: string; Icon: typeof Sun }> = [
  { value: 'auto', label: 'Comme le système', Icon: Monitor },
  { value: 'clair', label: 'Clair', Icon: Sun },
  { value: 'sombre', label: 'Sombre', Icon: Moon },
];

export default function ReglagesPage() {
  const { prefs, dark, set, photo } = usePrefs();
  const data = useDash();
  const { email, signOut } = useData();
  const scene = SCENES.find((s) => s.id === prefs.wallpaper) ?? SCENES[0]!;

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader title="Réglages." lead="L’apparence de ce tableau de bord, gardée dans ce navigateur. Ton téléphone n’est pas touché." />

      <Panel title="Thème">
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Thème">
          {THEMES.map(({ value, label, Icon }) => (
            <Choice key={value} selected={prefs.theme === value} onClick={() => set({ theme: value })} label={label}>
              <span className="flex h-16 items-center justify-center gap-3">
                <Icon size={20} strokeWidth={2.1} aria-hidden />
                <span className="text-[15px] font-semibold">{label}</span>
              </span>
            </Choice>
          ))}
        </div>
      </Panel>

      <Panel
        className="mt-6"
        title="Fond d’écran"
        aside={
          prefs.wallpaper === 'photo' && photo ? undefined : (
            <Switch label="Animation du fond" checked={prefs.motion} onChange={(motion) => set({ motion })} />
          )
        }
      >
        <div className="grid grid-cols-3 gap-4 xl:grid-cols-5" role="radiogroup" aria-label="Fond d’écran">
          {SCENES.map((s) => (
            <Choice key={s.id} selected={prefs.wallpaper === s.id} onClick={() => set({ wallpaper: s.id })} label={s.name}>
              <ScenePreview scene={s} dark={dark} />
              <span className="block px-1 pb-0.5 pt-2.5 text-left text-[14px] font-semibold">{s.name}</span>
            </Choice>
          ))}
          <PhotoTile />
        </div>
        <Slider
          className="mt-6"
          label={prefs.wallpaper === 'photo' && photo ? 'Flou de la photo' : 'Flou du fond'}
          hint="0 % : net. 50 % : le flou d’origine."
          value={prefs.blur}
          onChange={(blur) => set({ blur })}
        />
      </Panel>

      <Panel
        className="mt-6"
        title="Texture"
        aside={<Switch label="Texture sur le fond" checked={prefs.textureOn} onChange={(textureOn) => set({ textureOn })} />}
      >
        <p className="-mt-2 mb-5 text-[14px] text-ink-2">
          Une trame posée sur le fond d’écran, derrière le verre. Choisir une texture l’active.
        </p>
        <div
          className={cx('grid grid-cols-3 gap-4 transition-opacity xl:grid-cols-5', !prefs.textureOn && 'opacity-50')}
          role="radiogroup"
          aria-label="Texture"
        >
          {TEXTURES.map((t) => (
            <Choice
              key={t.id}
              selected={prefs.textureOn && prefs.texture === t.id}
              onClick={() => set({ texture: t.id, textureOn: true })}
              label={t.name}
            >
              <span
                className="tex-preview relative block h-24 overflow-hidden rounded-[16px]"
                style={{ background: skyGradient(dark ? scene.night : scene.day) }}
              >
                <span className={cx('garden-screen', `tex-${t.id}`)} />
              </span>
              <span className="block px-1 pb-0.5 pt-2.5 text-left text-[14px] font-semibold">{t.name}</span>
            </Choice>
          ))}
        </div>
        <Slider
          className="mt-6"
          label="Opacité de la texture"
          hint="100 % : la trame à sa force d’origine."
          value={prefs.textureOpacity}
          disabled={!prefs.textureOn}
          onChange={(textureOpacity) => set({ textureOpacity })}
        />
      </Panel>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Navigation">
          <Row
            title="Barre de navigation repliée"
            hint="Seulement les icônes, pour laisser plus de place aux pages."
          >
            <Switch hideLabel label="Barre de navigation repliée" checked={prefs.collapsed} onChange={(collapsed) => set({ collapsed })} />
          </Row>
        </Panel>

        <Panel title="Tes données" aside="Fichiers CSV, lisibles dans Excel">
          <div className="flex flex-wrap gap-3">
            <button type="button" className="pill" onClick={() => exportWorkouts(data)} disabled={!data.muscu.workouts.length}>
              <Download size={15} aria-hidden /> Séances
            </button>
            <button type="button" className="pill" onClick={() => exportMeals(data)} disabled={!data.sante.meals.length}>
              <Download size={15} aria-hidden /> Repas par jour
            </button>
            <button type="button" className="pill" onClick={() => exportWeights(data)} disabled={!data.sante.weights.length}>
              <Download size={15} aria-hidden /> Pesées
            </button>
          </div>
        </Panel>
      </div>

      {!data.demo && (
        <Panel className="mt-6" title="Compte">
          <Row title={email ?? 'Connecté'} hint="Le même compte que l’app sur ton téléphone.">
            <button type="button" className="pill" onClick={() => void signOut()}>
              <LogOut size={15} aria-hidden /> Se déconnecter
            </button>
          </Row>
        </Panel>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- briques --- */

function Choice({
  selected,
  onClick,
  label,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onClick}
      className={cx(
        'group relative w-full rounded-[22px] p-2 text-ink transition-[box-shadow,background-color,transform] duration-200 active:scale-[0.98]',
        selected
          ? 'bg-glass/60 shadow-[inset_0_0_0_2px_rgb(var(--muscu)),0_10px_24px_-14px_rgb(var(--muscu)/0.8)]'
          : 'bg-glass/25 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.4)] hover:bg-glass/45',
      )}
    >
      {children}
      {selected && (
        <span className="absolute right-3.5 top-3.5 grid h-6 w-6 place-items-center rounded-full bg-muscu text-white shadow-[0_2px_8px_rgb(var(--muscu)/0.5)]">
          <Check size={14} strokeWidth={3} aria-hidden />
        </span>
      )}
    </button>
  );
}

/** Interrupteur : une piste de verre et une bille qui glisse. */
export function Switch({
  label,
  checked,
  onChange,
  hideLabel,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hideLabel?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[14px] font-medium text-ink-2">
      {!hideLabel && label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-[30px] w-[52px] shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-muscu shadow-[inset_0_1px_2px_rgb(0_0_0/0.2)]' : 'bg-ink/15 shadow-[inset_0_1px_3px_rgb(0_0_0/0.18)]',
        )}
      >
        <span
          className={cx(
            'absolute left-[3px] top-[3px] h-6 w-6 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.18),0_3px_8px_rgb(0_0_0/0.16)] transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
            checked ? 'translate-x-[22px]' : 'translate-x-0',
          )}
        />
      </button>
    </label>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <div>
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[13px] text-ink-2">{hint}</p>
      </div>
      {children}
    </div>
  );
}

/** Vignette fixe d'une scene : les trois plans peints dans une seule toile, chacun avec son flou. */
function ScenePreview({ scene, dark }: { scene: Scene; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const p = dark ? scene.night : scene.day;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const W = 1280;
    const H = 800;
    const k = c.width / W;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const [layer, blur] of [
      ['far', 26],
      ['mid', 10],
      ['near', 1.2],
    ] as const) {
      ctx.save();
      ctx.filter = `blur(${Math.max(0.4, blur * k * 2)}px)`;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      paintLayer(ctx, scene, layer, W, H, 0, p);
      ctx.restore();
    }
  }, [scene, p]);
  return (
    <span className="relative block h-24 overflow-hidden rounded-[16px]" style={{ background: skyGradient(p) }}>
      <canvas ref={ref} width={320} height={200} className="absolute inset-0 h-full w-full object-cover" aria-hidden />
    </span>
  );
}

/** La tuile « Ta photo » : importer une image a soi comme fond d'ecran. */
function PhotoTile() {
  const { prefs, set, photo, setPhoto } = usePrefs();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = prefs.wallpaper === 'photo' && !!photo;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setPhoto(await shrinkPhoto(file));
      set({ wallpaper: 'photo' });
    } catch (e) {
      setError(e instanceof DOMException ? 'Stockage du navigateur plein : choisis une image plus légère.' : e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const file = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => void pick(e.target.files?.[0])}
    />
  );

  if (!photo)
    return (
      <div>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="group flex h-full min-h-[146px] w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-ink/20 bg-glass/20 p-2 text-ink-2 transition-colors hover:border-muscu/60 hover:bg-glass/45 hover:text-ink active:scale-[0.98]"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-muscu/15 text-muscu-ink transition-transform group-hover:scale-105">
            <ImagePlus size={20} strokeWidth={2.1} aria-hidden />
          </span>
          <span className="text-[14px] font-semibold text-ink">{busy ? 'Import…' : 'Ta photo'}</span>
          <span className="text-[12px]">Importer une image</span>
        </button>
        {file}
        {error && <p className="mt-2 px-1 text-[12px] font-semibold text-sante-ink">{error}</p>}
      </div>
    );

  return (
    <div className="relative">
      <Choice selected={selected} onClick={() => set({ wallpaper: 'photo' })} label="Ta photo">
        <span className="block h-24 overflow-hidden rounded-[16px] bg-cover bg-center" style={{ backgroundImage: `url("${photo}")` }} />
        <span className="block px-1 pb-0.5 pt-2.5 text-left text-[14px] font-semibold">Ta photo</span>
      </Choice>
      <span className="absolute bottom-2 right-2 flex gap-0.5">
        <button
          type="button"
          aria-label="Changer de photo"
          title="Changer de photo"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="grid h-8 w-8 place-items-center rounded-full text-ink-2 transition-colors hover:bg-glass/70 hover:text-ink"
        >
          <RefreshCw size={14} strokeWidth={2.2} />
        </button>
        <button
          type="button"
          aria-label="Retirer la photo"
          title="Retirer la photo"
          onClick={() => {
            setPhoto(null);
            if (prefs.wallpaper === 'photo') set({ wallpaper: 'jardin' });
          }}
          className="grid h-8 w-8 place-items-center rounded-full text-ink-2 transition-colors hover:bg-glass/70 hover:text-ink"
        >
          <Trash2 size={14} strokeWidth={2.2} />
        </button>
      </span>
      {file}
      {error && <p className="mt-2 px-1 text-[12px] font-semibold text-sante-ink">{error}</p>}
    </div>
  );
}

/** Curseur de 0 a 100 %, dans le verre du site. */
function Slider({
  label,
  hint,
  value,
  onChange,
  disabled,
  className,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cx(
        'flex items-center gap-5 rounded-[20px] bg-glass/25 px-5 py-3.5 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.4)]',
        disabled && 'opacity-60',
        className,
      )}
    >
      <span className="w-[200px] shrink-0">
        <span className="block text-[15px] font-semibold text-ink">{label}</span>
        <span className="block text-[12px] text-ink-2">{hint}</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range min-w-0 flex-1"
        style={{ '--fill': `${value}%` } as CSSProperties}
      />
      <output className="num w-14 shrink-0 text-right font-display text-[20px] font-bold tracking-[-0.02em] text-ink">{value}&nbsp;%</output>
    </label>
  );
}
