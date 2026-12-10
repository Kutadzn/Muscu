import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { MUSCLE_GROUP_LABELS } from '@/data/seedExercises';
import { workoutVolume, workoutWorkingSetCount } from '@/lib/metrics';
import type { Workout } from '@/types/domain';
import { PageHeader } from '~/components/PageHeader';
import { RecordsList } from '~/components/RecordsList';
import { Panel } from '~/components/Section';
import { TimeChart } from '~/charts/TimeChart';
import { useDash } from '~/data/DataProvider';
import { addDays, dailyMacros, dayKey, latestRecords, mondayOf, muscleWeeks, targets, weightSeries } from '~/data/derive';
import { cx, fmt, fmt1, fmtDay } from '~/lib';

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

interface MonthStats {
  sessions: number;
  volume: number;
  sets: number;
  minutes: number | null;
}

function statsOf(ws: Workout[]): MonthStats {
  const timed = ws.filter((w) => w.durationSec);
  return {
    sessions: ws.length,
    volume: ws.reduce((s, w) => s + workoutVolume(w), 0),
    sets: ws.reduce((s, w) => s + workoutWorkingSetCount(w), 0),
    minutes: timed.length ? timed.reduce((s, w) => s + (w.durationSec ?? 0), 0) / timed.length / 60 : null,
  };
}

/**
 * Le bilan d'un mois, a lire d'une traite ou a imprimer (le bouton passe par
 * l'impression du navigateur, qui sait aussi enregistrer en PDF).
 */
export default function BilanPage() {
  const data = useDash();
  const now = useMemo(() => new Date(), [data]);
  const [offset, setOffset] = useState(0);
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  const prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
  const first = data.muscu.workouts[0];
  const canPrev = !!first && first.startedAt < start.getTime();

  const v = useMemo(() => {
    const { workouts, exercises } = data.muscu;
    const inRange = (a: Date, b: Date) => workouts.filter((w) => w.startedAt >= a.getTime() && w.startedAt < b.getTime());
    const month = inRange(start, end);
    // Mois en cours : on compare au meme nombre de jours du mois precedent, pas au mois entier.
    const prevEnd = offset === 0 ? new Date(Math.min(start.getTime(), prevStart.getTime() + (now.getTime() - start.getTime()))) : start;
    const prev = inRange(prevStart, prevEnd);
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const records = latestRecords(
      workouts.filter((w) => w.startedAt < end.getTime()),
      byId,
      80,
    )
      .filter((r) => r.date >= start && r.date < end)
      .slice(0, 8);

    const days: Array<{ at: Date; value: number }> = [];
    for (let d = new Date(start); d < end && d <= now; d = addDays(d, 1)) {
      const k = dayKey(d);
      days.push({ at: d, value: Math.round(month.filter((w) => dayKey(new Date(w.startedAt)) === k).reduce((s, w) => s + workoutVolume(w), 0)) });
    }

    const groupOf = (id: string) => byId.get(id)?.muscleGroup;
    // Les semaines qui touchent le mois (seules les seances du mois y sont comptees).
    const mondays: Date[] = [];
    for (let d = mondayOf(start); d < end; d = addDays(d, 7)) mondays.push(d);
    const muscles = muscleWeeks(month, groupOf, mondays)
      .filter((m) => m.total > 0)
      .sort((a, b) => b.total - a.total);

    const macros = dailyMacros(data.sante);
    const logged = [...macros].filter(([k, m]) => k >= dayKey(start) && k < dayKey(end) && m.kcal > 0).map(([, m]) => m);
    const weights = weightSeries(data.sante, 400).filter((p) => p.date >= start && p.date < end);

    return {
      month: statsOf(month),
      prev: statsOf(prev),
      records,
      days,
      muscles,
      kcal: logged.length ? logged.reduce((s, m) => s + m.kcal, 0) / logged.length : null,
      protein: logged.length ? logged.reduce((s, m) => s + m.protein, 0) / logged.length : null,
      logged: logged.length,
      weightFrom: weights[0]?.trend ?? null,
      weightTo: weights[weights.length - 1]?.trend ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, offset]);

  const goal = targets(data.sante);
  const title = MONTH.format(start);
  const current = offset === 0;
  const maxSets = Math.max(1, ...v.muscles.map((m) => m.total));

  const lead =
    v.month.sessions > 0
      ? `${v.month.sessions} séance${v.month.sessions > 1 ? 's' : ''}, ${fmt(v.month.volume / 1000)} tonnes soulevées${
          v.records.length ? ` et ${v.records.length} record${v.records.length > 1 ? 's' : ''}` : ''
        }${current ? ' pour l’instant' : ''}.`
      : 'Aucune séance ce mois-ci.';

  return (
    <div className="bilan mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader
        title="Bilan."
        lead={lead}
        aside={
          <span className="flex items-center gap-1 print:hidden">
            <button
              type="button"
              aria-label="Mois précédent"
              disabled={!canPrev}
              onClick={() => setOffset((o) => o - 1)}
              className="grid h-8 w-8 place-items-center rounded-full hover:bg-glass/50 disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>
            <span className="min-w-[130px] text-center font-semibold text-ink first-letter:uppercase">{title}</span>
            <button
              type="button"
              aria-label="Mois suivant"
              disabled={current}
              onClick={() => setOffset((o) => o + 1)}
              className="grid h-8 w-8 place-items-center rounded-full hover:bg-glass/50 disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </span>
        }
      />
      <div className="-mt-6 mb-8 flex items-center justify-between">
        <p className="hidden text-[18px] font-semibold first-letter:uppercase print:block">{title}</p>
        <button type="button" className="pill ml-auto print:hidden" onClick={() => window.print()}>
          <Printer size={15} aria-hidden /> Imprimer ou enregistrer en PDF
        </button>
      </div>

      <div className="glass grid grid-cols-2 lg:grid-cols-4">
        <Kpi current={current} label="Séances" value={String(v.month.sessions)} prev={v.prev.sessions} cur={v.month.sessions} />
        <Kpi current={current} label="Volume" value={`${fmt(v.month.volume / 1000)} t`} prev={v.prev.volume} cur={v.month.volume} />
        <Kpi current={current} label="Séries effectives" value={fmt(v.month.sets)} prev={v.prev.sets} cur={v.month.sets} />
        <Kpi
          label="Durée moyenne"
          value={v.month.minutes != null ? `${Math.round(v.month.minutes)} min` : '—'}
          last
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Volume par jour">
          {v.days.some((d) => d.value > 0) ? (
            <TimeChart
              points={v.days}
              color="rgb(var(--muscu))"
              mode="bars"
              height={240}
              format={(x) => (x > 0 ? `${fmt(x)} kg` : 'Repos')}
              label={(p) => fmtDay(p.at)}
              ariaLabel="Volume soulevé par jour du mois"
            />
          ) : (
            <p className="text-[15px] text-ink-2">Aucune séance ce mois-ci.</p>
          )}
        </Panel>
        <Panel title="Records du mois">
          {v.records.length ? (
            <RecordsList records={v.records} now={now} />
          ) : (
            <p className="text-[15px] text-ink-2">Pas de record ce mois-ci.</p>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Séries par muscle">
          {v.muscles.length ? (
            <ul className="flex flex-col gap-2.5">
              {v.muscles.map((m) => (
                <li key={m.group} className="grid grid-cols-[110px_minmax(0,1fr)_44px] items-center gap-3">
                  <span className="truncate text-[14px] font-medium text-ink">{MUSCLE_GROUP_LABELS[m.group]}</span>
                  <span className="h-3 overflow-hidden rounded-full bg-ink/[0.06]">
                    <span className="block h-full rounded-full bg-muscu" style={{ width: `${(m.total / maxSets) * 100}%` }} />
                  </span>
                  <span className="num text-right text-[14px] font-semibold">{m.total}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-ink-2">Aucune série ce mois-ci.</p>
          )}
        </Panel>
        <Panel title="Santé" aside={v.logged ? `${v.logged} jour${v.logged > 1 ? 's' : ''} de repas saisis` : undefined}>
          <dl className="grid grid-cols-2 gap-6">
            <Fig label="Calories / jour" value={v.kcal != null ? `${fmt(v.kcal)} kcal` : '—'} hint={goal ? `Cible ${fmt(goal.kcal)}` : undefined} />
            <Fig label="Protéines / jour" value={v.protein != null ? `${fmt(v.protein)} g` : '—'} hint={goal ? `Cible ${fmt(goal.protein)} g` : undefined} />
            <Fig
              label="Poids (tendance)"
              value={v.weightTo != null ? `${fmt1(v.weightTo)} kg` : '—'}
              hint={
                v.weightFrom != null && v.weightTo != null
                  ? `${v.weightTo - v.weightFrom < 0 ? '−' : '+'}${fmt1(Math.abs(v.weightTo - v.weightFrom))} kg sur le mois`
                  : undefined
              }
            />
          </dl>
        </Panel>
      </div>
    </div>
  );
}

function Kpi({ label, value, prev, cur, last, current }: { label: string; value: string; prev?: number; cur?: number; last?: boolean; current?: boolean }) {
  const delta = prev && cur !== undefined ? (cur - prev) / prev : null;
  return (
    <div className={cx('px-7 pb-6 pt-7', !last && 'lg:border-r lg:border-rim/35 dark:lg:border-rim/10')}>
      <p className="mb-3 text-[14px] font-medium text-ink-2">{label}</p>
      <p className="num font-display text-[40px] font-bold leading-none tracking-[-0.04em]">{value}</p>
      {delta !== null ? (
        <p className={cx('mt-2 flex items-center gap-1 text-[13px] font-semibold', delta >= 0 ? 'text-up' : 'text-ink-2')}>
          {delta >= 0 ? <ArrowUpRight size={15} strokeWidth={2.6} aria-hidden /> : <ArrowDownRight size={15} strokeWidth={2.6} aria-hidden />}
          <span className="num">
            {delta >= 0 ? '+' : '−'}
            {Math.abs(Math.round(delta * 100))}&nbsp;% vs {current ? 'même période' : 'mois précédent'}
          </span>
        </p>
      ) : (
        <p className="mt-2 text-[13px] text-ink-3">&nbsp;</p>
      )}
    </div>
  );
}

function Fig({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-ink-2">{label}</dt>
      <dd className="num mt-1 font-display text-[24px] font-bold tracking-[-0.03em] text-ink">{value}</dd>
      {hint && <dd className="text-[12px] text-ink-2">{hint}</dd>}
    </div>
  );
}
