import { Check, Download, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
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
  const { prefs, dark, set } = usePrefs();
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
          <Switch
            label="Animation du fond"
            checked={prefs.motion}
            onChange={(motion) => set({ motion })}
          />
        }
      >
        <div className="grid grid-cols-3 gap-4 xl:grid-cols-5" role="radiogroup" aria-label="Fond d’écran">
          {SCENES.map((s) => (
            <Choice key={s.id} selected={prefs.wallpaper === s.id} onClick={() => set({ wallpaper: s.id })} label={s.name}>
              <ScenePreview scene={s} dark={dark} />
              <span className="block px-1 pb-0.5 pt-2.5 text-left text-[14px] font-semibold">{s.name}</span>
            </Choice>
          ))}
        </div>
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
        'group relative rounded-[22px] p-2 text-ink transition-[box-shadow,background-color,transform] duration-200 active:scale-[0.98]',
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
            'absolute top-[3px] h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.25)] transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
            checked ? 'translate-x-[25px]' : 'translate-x-[3px]',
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
