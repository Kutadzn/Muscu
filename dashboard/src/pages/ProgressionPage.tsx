import { Search, Target, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EXERCISE_METRIC_LABELS, exerciseSeries, muscleLoad, trainedExercises, type ExerciseMetric } from '@/lib/analytics';
import { MUSCLE_GROUP_LABELS } from '@/data/seedExercises';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { Segmented } from '~/components/Segmented';
import { TimeChart } from '~/charts/TimeChart';
import { useDash } from '~/data/DataProvider';
import { weeks as weekStats } from '~/data/derive';
import { cx, fmt, fmt1, fmtAgo, fmtShort } from '~/lib';
import { usePrefs } from '~/prefs';
import { useHashParam } from '~/route';
import type { ExerciseSessionStat } from '@/lib/analytics';

type Period = '3m' | '6m' | '1a' | 'tout';
const PERIOD_DAYS: Record<Period, number> = { '3m': 91, '6m': 182, '1a': 365, tout: Infinity };
const PERIODS: Array<{ value: Period; label: string }> = [
  { value: '3m', label: '3 mois' },
  { value: '6m', label: '6 mois' },
  { value: '1a', label: '1 an' },
  { value: 'tout', label: 'Tout' },
];
const METRICS: Array<{ value: ExerciseMetric; label: string }> = (['e1rm', 'charge', 'volume', 'reps'] as const).map(
  (m) => ({ value: m, label: EXERCISE_METRIC_LABELS[m] }),
);

const unit = (m: ExerciseMetric) => (m === 'reps' ? 'reps' : 'kg');
const show = (m: ExerciseMetric, v: number) => `${m === 'volume' || m === 'reps' ? fmt(v) : fmt1(v)} ${unit(m)}`;

export default function ProgressionPage() {
  const data = useDash();
  const { workouts, exercises } = data.muscu;
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const trained = useMemo(() => trainedExercises(workouts).filter((t) => byId.has(t.id)), [workouts, byId]);

  const [selected, setSelected] = useState<string | null>(null);
  const [metric, setMetric] = useState<ExerciseMetric>('e1rm');
  const [period, setPeriod] = useState<Period>('6m');
  const [query, setQuery] = useState('');

  // Ouvert depuis la recherche : #/progression/<id du mouvement>.
  const param = useHashParam();
  useEffect(() => {
    if (param && byId.has(param)) setSelected(param);
  }, [param, byId]);
  const { prefs, set } = usePrefs();

  const current = selected ?? trained[0]?.id ?? null;
  const exercise = current ? byId.get(current) : undefined;
  const now = Date.now();

  const series = useMemo(() => {
    if (!current) return [];
    const from = now - PERIOD_DAYS[period] * 86_400_000;
    return exerciseSeries(workouts, current).filter((s) => s.at >= from);
  }, [workouts, current, period, now]);

  const points = series.map((s) => ({ at: new Date(s.at), value: s[metric] }));
  const first = points[0]?.value ?? 0;
  const lastValue = points[points.length - 1]?.value ?? 0;
  const best = points.reduce((m, p) => Math.max(m, p.value), 0);
  const change = points.length > 1 && first > 0 ? lastValue - first : null;

  const filtered = trained.filter((t) =>
    byId.get(t.id)!.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  // Series par semaine et par muscle, sur les 4 dernieres semaines.
  const load = useMemo(() => {
    const from = now - 28 * 86_400_000;
    return muscleLoad(
      workouts.filter((w) => w.startedAt >= from),
      (id) => byId.get(id)?.muscleGroup,
      4,
    ).filter((m) => m.group !== 'cardio');
  }, [workouts, byId, now]);
  const maxLoad = Math.max(1, ...load.map((l) => l.setsPerWeek));

  const year = useMemo(() => weekStats(workouts, 52, new Date(now)), [workouts, now]);

  const lead =
    exercise && change !== null && metric === 'e1rm'
      ? `${exercise.name} : ${change >= 0 ? '+' : '−'}${fmt1(Math.abs(change))} kg de 1RM estimé sur la période.`
      : 'Chaque mouvement, séance après séance.';

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader title="Progression." lead={lead} />

      {trained.length === 0 ? (
        <Panel title="Aucun mouvement pour l’instant">
          <p className="text-[15px] text-ink-2">Les courbes apparaîtront après tes premières séances.</p>
        </Panel>
      ) : (
        <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-6">
          <section className="glass flex max-h-[640px] flex-col p-5" aria-label="Mouvements">
            <label className="relative mb-4 block">
              <span className="sr-only">Rechercher un mouvement</span>
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher"
                className="field !h-11 !pl-10"
              />
            </label>
            <ul className="-mx-2 flex-1 overflow-y-auto px-2">
              {filtered.map((t) => {
                const ex = byId.get(t.id)!;
                const active = t.id === current;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(t.id)}
                      aria-pressed={active}
                      className={cx(
                        'flex w-full items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors',
                        active ? 'bg-glass/60 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.6)]' : 'hover:bg-glass/30',
                      )}
                    >
                      <span className="min-w-0">
                        <span className={cx('block truncate text-[14px]', active ? 'font-semibold text-ink' : 'font-medium text-ink')}>
                          {ex.name}
                        </span>
                        <span className="block text-[12px] text-ink-3">{MUSCLE_GROUP_LABELS[ex.muscleGroup]}</span>
                      </span>
                      <span className="num shrink-0 text-[12px] text-ink-3">{t.sessions}</span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && <li className="px-3 py-2 text-[14px] text-ink-2">Aucun mouvement trouvé.</li>}
            </ul>
          </section>

          <section className="glass p-7" aria-label={exercise?.name}>
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-[30px] font-bold leading-tight tracking-[-0.03em]">{exercise?.name}</h2>
                <p className="mt-1 text-[14px] text-ink-2">
                  {exercise ? MUSCLE_GROUP_LABELS[exercise.muscleGroup] : ''}
                  {series.length > 0 && ` · dernière fois ${fmtAgo(new Date(series[series.length - 1]!.at), new Date(now))}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Segmented label="Mesure" value={metric} options={METRICS} onChange={setMetric} />
                <Segmented label="Période" value={period} options={PERIODS} onChange={setPeriod} />
              </div>
            </header>

            <dl className="mb-6 grid grid-cols-4 gap-6">
              <Fig label="Dernière séance" value={points.length ? show(metric, lastValue) : '—'} />
              <Fig label="Meilleure" value={points.length ? show(metric, best) : '—'} />
              <Fig
                label="Évolution"
                value={change === null ? '—' : `${change >= 0 ? '+' : '−'}${show(metric, Math.abs(change))}`}
                tone={change === null ? undefined : change >= 0 ? 'up' : 'down'}
              />
              <Fig label="Séances" value={String(points.length)} />
            </dl>

            {points.length ? (
              <TimeChart
                points={points}
                color="rgb(var(--muscu))"
                height={300}
                format={(v) => show(metric, v)}
                target={metric === 'e1rm' && current ? (prefs.goals[current] ?? null) : null}
                label={(p) => `Séance du ${fmtShort(p.at)}`}
                ariaLabel={`${EXERCISE_METRIC_LABELS[metric]} au fil des séances`}
              />
            ) : (
              <p className="py-16 text-center text-[15px] text-ink-2">Aucune séance de ce mouvement sur la période.</p>
            )}

            {current && (
              <GoalBar
                key={current}
                goal={prefs.goals[current] ?? null}
                series={exerciseSeries(workouts, current)}
                onChange={(kg) => {
                  const goals = { ...prefs.goals };
                  if (kg === null) delete goals[current];
                  else goals[current] = kg;
                  set({ goals });
                  if (kg !== null) setMetric('e1rm');
                }}
              />
            )}
          </section>
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-6">
        <Panel title="Séries par muscle" aside="Par semaine, sur 4 semaines">
          {load.length ? (
            <ul className="flex flex-col gap-3">
              {load.map((l) => (
                <li key={l.group} className="grid grid-cols-[110px_minmax(0,1fr)_56px] items-center gap-3">
                  <span className="truncate text-[14px] font-medium text-ink">{MUSCLE_GROUP_LABELS[l.group]}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-ink/[0.07]">
                    <span
                      className="block h-full rounded-full bg-muscu"
                      style={{ width: `${(l.setsPerWeek / maxLoad) * 100}%` }}
                    />
                  </span>
                  <span className="num text-right text-[14px] font-semibold text-ink">{fmt1(l.setsPerWeek)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-ink-2">Aucune séance ces 4 dernières semaines.</p>
          )}
        </Panel>
        <Panel title="Volume sur un an" aside="Par semaine">
          <TimeChart
            points={year.map((w) => ({ at: w.start, value: w.volumeKg }))}
            color="rgb(var(--muscu))"
            mode="bars"
            height={240}
            format={(v) => `${fmt(v)} kg`}
            label={(p) => `Semaine du ${fmtShort(p.at)}`}
            ariaLabel="Volume soulevé par semaine sur un an"
          />
        </Panel>
      </div>
    </div>
  );
}

function Fig({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-ink-2">{label}</dt>
      <dd
        className={cx(
          'num mt-1 font-display text-[26px] font-bold tracking-[-0.03em]',
          tone === 'up' ? 'text-up' : 'text-ink',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/* ---------------------------------------------------------- objectif --- */

const DAY_MS = 86_400_000;

/**
 * Tendance du 1RM estime sur les 12 dernieres semaines (droite des moindres
 * carres), en kg par semaine. null s'il y a trop peu de seances pour dire.
 */
export function e1rmTrend(series: ExerciseSessionStat[], now = Date.now()): { perWeek: number; current: number } | null {
  const pts = series.filter((s) => s.at >= now - 84 * DAY_MS && s.e1rm > 0);
  if (pts.length < 3) return null;
  const xs = pts.map((p) => p.at / (7 * DAY_MS));
  const ys = pts.map((p) => p.e1rm);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0);
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  const perWeek = num / den;
  const current = my + perWeek * (now / (7 * DAY_MS) - mx);
  return { perWeek, current };
}

function GoalBar({
  goal,
  series,
  onChange,
}: {
  goal: number | null;
  series: ExerciseSessionStat[];
  onChange: (kg: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal ? String(goal) : '');
  const best = series.reduce((m, s) => Math.max(m, s.e1rm), 0);
  const trend = e1rmTrend(series);

  const save = () => {
    const v = Number(draft.replace(',', '.'));
    onChange(Number.isFinite(v) && v > 0 ? Math.round(v * 2) / 2 : null);
    setEditing(false);
  };

  let projection = '';
  if (goal && trend) {
    const left = goal - trend.current;
    if (best >= goal) projection = 'Objectif atteint, bravo.';
    else if (trend.perWeek <= 0.02) projection = 'À ce rythme, la courbe ne va pas encore vers l’objectif.';
    else {
      const weeks = left / trend.perWeek;
      const eta = new Date(Date.now() + weeks * 7 * DAY_MS);
      projection = `À ton rythme (${fmt1(trend.perWeek)} kg par semaine), vers le ${fmtShort(eta)}${
        eta.getFullYear() !== new Date().getFullYear() ? ` ${eta.getFullYear()}` : ''
      }.`;
    }
  } else if (goal) projection = 'Pas encore assez de séances récentes pour estimer une date.';

  return (
    <div className="mt-6 flex items-center gap-4 border-t border-rim/35 pt-5 dark:border-rim/10">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muscu/15 text-muscu-ink">
        <Target size={18} strokeWidth={2.2} aria-hidden />
      </span>
      {editing ? (
        <form
          className="flex flex-1 items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="flex items-center gap-2 text-[14px] font-medium text-ink">
            1RM visé
            <input
              autoFocus
              inputMode="decimal"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={best ? fmt1(Math.ceil((best * 1.1) / 2.5) * 2.5) : '100'}
              className="field num !h-10 !w-24 text-right"
            />
            kg
          </label>
          <button type="submit" className="pill pill-primary">
            Enregistrer
          </button>
          <button type="button" className="pill" onClick={() => setEditing(false)}>
            Annuler
          </button>
        </form>
      ) : goal ? (
        <>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-ink">
              Objectif : <span className="num">{fmt1(goal)} kg</span> de 1RM estimé
              <span className="ml-2 font-normal text-ink-2">
                · encore <span className="num">{fmt1(Math.max(0, goal - best))} kg</span> au-dessus du record
              </span>
            </p>
            <p className="mt-0.5 text-[13px] text-ink-2">{projection}</p>
          </div>
          <button type="button" className="pill" onClick={() => setEditing(true)}>
            Modifier
          </button>
          <button type="button" aria-label="Retirer l’objectif" title="Retirer l’objectif" className="pill !w-10 justify-center !p-0" onClick={() => onChange(null)}>
            <X size={15} />
          </button>
        </>
      ) : (
        <>
          <p className="flex-1 text-[14px] text-ink-2">Fixe un 1RM à atteindre : la courbe montre la cible et une date estimée.</p>
          <button type="button" className="pill pill-primary" onClick={() => setEditing(true)}>
            Fixer un objectif
          </button>
        </>
      )}
    </div>
  );
}
