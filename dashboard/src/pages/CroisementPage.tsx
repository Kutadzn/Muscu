import { useMemo, useState } from 'react';
import { trainedExercises } from '@/lib/analytics';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { Segmented } from '~/components/Segmented';
import { Select } from '~/components/Select';
import { SyncedWeeks, type WeekRow } from '~/charts/SyncedWeeks';
import { useDash } from '~/data/DataProvider';
import { crossWeeks, dailyMacros, targets, weekStarts, type CrossWeek } from '~/data/derive';
import { cx, fmt, fmt1 } from '~/lib';

type Span = '12' | '26' | '52';
const SPANS: Array<{ value: Span; label: string }> = [
  { value: '12', label: '12 semaines' },
  { value: '26', label: '6 mois' },
  { value: '52', label: '1 an' },
];

const signed = (v: number, unit: string) => `${v >= 0 ? '+' : '−'}${fmt1(Math.abs(v))} ${unit}`;

interface Bucket {
  weeks: number;
  kcal: number | null;
  weightPerWeek: number | null;
  e1rmPerWeek: number | null;
  volume: number | null;
}

/**
 * Les semaines completes, rangees selon l'assiette (au-dessus ou en dessous
 * de la cible, ou de la mediane sans cible), et ce qui s'est passe ces
 * semaines-la sur la balance et la barre.
 */
function buckets(rows: CrossWeek[], threshold: number) {
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const make = (keep: (kcal: number) => boolean): Bucket => {
    const kcal: number[] = [];
    const weight: number[] = [];
    const e1rm: number[] = [];
    const volume: number[] = [];
    let lastE1rm: number | null = null;
    rows.forEach((r, i) => {
      const prev = rows[i - 1];
      const prevE1rm = lastE1rm;
      if (r.e1rm != null) lastE1rm = r.e1rm;
      if (r.kcal == null || !keep(r.kcal)) return;
      kcal.push(r.kcal);
      if (r.volumeKg > 0) volume.push(r.volumeKg);
      if (prev?.weight != null && r.weight != null) weight.push(r.weight - prev.weight);
      if (prevE1rm != null && r.e1rm != null) e1rm.push(r.e1rm - prevE1rm);
    });
    return { weeks: kcal.length, kcal: mean(kcal), weightPerWeek: mean(weight), e1rmPerWeek: mean(e1rm), volume: mean(volume) };
  };
  return { above: make((k) => k >= threshold), below: make((k) => k < threshold) };
}

export default function CroisementPage() {
  const data = useDash();
  const now = useMemo(() => new Date(), [data]);
  const { workouts, exercises } = data.muscu;
  const [span, setSpan] = useState<Span>('26');
  const count = Number(span);

  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const trained = useMemo(() => trainedExercises(workouts).filter((t) => byId.has(t.id)), [workouts, byId]);
  const [picked, setPicked] = useState<string | null>(null);
  const exerciseId = picked ?? trained[0]?.id ?? null;
  const exercise = exerciseId ? byId.get(exerciseId) : undefined;

  const macros = useMemo(() => dailyMacros(data.sante), [data.sante]);
  const starts = useMemo(() => weekStarts(count, now), [count, now]);
  const rows = useMemo(
    () => crossWeeks(workouts, data.sante, macros, starts, exerciseId),
    [workouts, data.sante, macros, starts, exerciseId],
  );
  const goal = targets(data.sante);

  // Seules les semaines completes comptent dans la comparaison.
  const complete = rows.slice(0, -1);
  const logged = complete.filter((r) => r.kcal != null).map((r) => r.kcal!);
  const median = logged.length ? [...logged].sort((a, b) => a - b)[Math.floor(logged.length / 2)]! : null;
  const threshold = goal?.kcal ?? median;
  const split = threshold != null ? buckets(complete, threshold) : null;
  const usable = split && split.above.weeks >= 2 && split.below.weeks >= 2;

  const lead =
    usable && exercise && split.above.e1rmPerWeek != null && split.below.e1rmPerWeek != null
      ? `${goal ? 'Au-dessus de ta cible' : 'Les semaines où tu manges le plus'}, ton 1RM estimé en ${exercise.name.toLowerCase()} bouge de ${signed(split.above.e1rmPerWeek, 'kg')} par semaine ; ${goal ? 'en dessous' : 'les autres'}, de ${signed(split.below.e1rmPerWeek, 'kg')}.`
      : 'L’entraînement, l’assiette et la balance, semaine par semaine, sur le même axe.';

  const trackRows: WeekRow[] = [
    {
      id: 'volume',
      label: 'Volume soulevé',
      color: 'rgb(var(--muscu))',
      mode: 'bars',
      values: rows.map((r) => (r.volumeKg > 0 ? r.volumeKg : null)),
      format: (v) => `${fmt(v)} kg`,
      empty: 'Repos',
    },
    {
      id: 'e1rm',
      label: '1RM estimé',
      color: 'rgb(var(--muscu))',
      mode: 'line',
      values: rows.map((r) => r.e1rm),
      format: (v) => `${fmt1(v)} kg`,
      empty: 'Pas travaillé',
    },
    {
      id: 'kcal',
      label: 'Calories · moyenne/jour',
      color: 'rgb(var(--sante))',
      mode: 'bars',
      values: rows.map((r) => r.kcal),
      format: (v) => `${fmt(v)} kcal`,
      target: goal?.kcal ?? null,
      empty: 'Peu saisi',
    },
    {
      id: 'protein',
      label: 'Protéines · moyenne/jour',
      color: 'rgb(var(--sante))',
      mode: 'bars',
      values: rows.map((r) => r.protein),
      format: (v) => `${fmt(v)} g`,
      target: goal?.protein ?? null,
      empty: 'Peu saisi',
    },
    {
      id: 'weight',
      label: 'Poids · tendance',
      color: 'rgb(var(--sante))',
      mode: 'line',
      values: rows.map((r) => r.weight),
      format: (v) => `${fmt1(v)} kg`,
      empty: 'Pas de pesée',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader
        title="Croisement."
        lead={lead}
        aside={<Segmented label="Période" value={span} options={SPANS} onChange={setSpan} />}
      />

      <Panel
        title="Semaine par semaine"
        aside={
          trained.length > 0 ? (
            <Select
              label="Mouvement suivi"
              value={exerciseId ?? ''}
              onChange={setPicked}
              groups={[{ options: trained.map((t) => ({ value: t.id, label: byId.get(t.id)!.name })) }]}
              searchable
              className="w-[260px]"
            />
          ) : undefined
        }
      >
        <SyncedWeeks starts={starts} rows={trackRows} />
      </Panel>

      <Panel className="mt-6" title="Ce que disent tes semaines" aside={threshold != null ? `Seuil : ${fmt(threshold)} kcal par jour${goal ? ' (ta cible)' : ' (ta médiane)'}` : undefined}>
        {usable ? (
          <>
            <div className="grid grid-cols-2 divide-x divide-rim/35 dark:divide-rim/10">
              <BucketCard
                title={goal ? 'Au-dessus de la cible' : 'Semaines les plus caloriques'}
                b={split.above}
                exercise={exercise?.name}
              />
              <BucketCard
                title={goal ? 'En dessous de la cible' : 'Semaines les moins caloriques'}
                b={split.below}
                exercise={exercise?.name}
              />
            </div>
            <p className="mt-5 text-[13px] leading-relaxed text-ink-2">
              Des moyennes sur tes semaines complètes avec au moins 3 jours de repas saisis, pas une preuve : le sommeil, le
              programme et la fatigue jouent aussi.
            </p>
          </>
        ) : (
          <p className="text-[15px] text-ink-2">
            Il faut au moins deux semaines de chaque côté du seuil, avec 3 jours de repas saisis ou plus, pour comparer.
            Allonge la période ou continue à saisir tes repas.
          </p>
        )}
      </Panel>
    </div>
  );
}

function BucketCard({ title, b, exercise }: { title: string; b: Bucket; exercise?: string }) {
  return (
    <section className="px-8 first:pl-0 last:pr-0">
      <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
      <p className="mt-0.5 text-[13px] text-ink-2">
        {b.weeks} semaine{b.weeks > 1 ? 's' : ''} · {b.kcal != null ? `${fmt(b.kcal)} kcal/jour en moyenne` : '—'}
        {exercise && ` · 1RM : ${exercise}`}
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-4">
        <Fig label="1RM estimé" value={b.e1rmPerWeek != null ? signed(b.e1rmPerWeek, 'kg') : '—'} hint="par semaine" up={b.e1rmPerWeek != null && b.e1rmPerWeek > 0} />
        <Fig label="Poids" value={b.weightPerWeek != null ? signed(b.weightPerWeek, 'kg') : '—'} hint="par semaine" />
        <Fig label="Volume" value={b.volume != null ? `${fmt(b.volume)} kg` : '—'} hint="par semaine" />
      </dl>
    </section>
  );
}

function Fig({ label, value, hint, up }: { label: string; value: string; hint: string; up?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[13px] font-medium text-ink-2">{label}</dt>
      <dd className={cx('num mt-1 font-display text-[24px] font-bold tracking-[-0.03em]', up ? 'text-up' : 'text-ink')}>{value}</dd>
      <dd className="text-[12px] text-ink-3">{hint}</dd>
    </div>
  );
}
