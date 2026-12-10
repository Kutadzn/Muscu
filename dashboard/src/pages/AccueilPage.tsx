import { useMemo } from 'react';
import { KpiBand } from '~/components/KpiBand';
import { RecentWorkouts } from '~/components/RecentWorkouts';
import { RecordsList } from '~/components/RecordsList';
import { Panel } from '~/components/Section';
import { WeeklyVolume } from '~/charts/WeeklyVolume';
import { WeightChart } from '~/charts/WeightChart';
import { YearHeatmap } from '~/charts/YearHeatmap';
import { useDash } from '~/data/DataProvider';
import {
  caloriesAvg,
  caloriesLastDays,
  dailyMacros,
  lastWeekSameStageKg,
  latestRecords,
  targets,
  thisWeekDays,
  weeks,
  weightSeries,
  workoutRow,
  yearDays,
} from '~/data/derive';
import { fmtDay } from '~/lib';
import { PageHeader } from '~/components/PageHeader';

const WORDS = ['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept'];

/** La phrase du jour, ecrite a partir des chiffres : ce qu'on retient en un coup d'oeil. */
function summary(done: number, goal: number, weightDelta: number | null): string {
  const n = WORDS[done] ?? String(done);
  let s =
    goal > 0
      ? `${n} séance${done > 1 ? 's' : ''} sur ${WORDS[goal]?.toLowerCase() ?? goal} cette semaine`
      : `${n} séance${done > 1 ? 's' : ''} cette semaine`;
  const left = goal - done;
  s += goal > 0 ? (left > 0 ? `, encore ${WORDS[left]?.toLowerCase() ?? left} à placer.` : ', objectif atteint.') : '.';
  if (weightDelta !== null)
    s +=
      weightDelta < -0.05
        ? ' Le poids descend doucement.'
        : weightDelta > 0.05
          ? ' Le poids remonte un peu.'
          : ' Le poids est stable.';
  return s;
}

export function AccueilPage() {
  const data = useDash();
  const now = useMemo(() => new Date(), [data]);

  const v = useMemo(() => {
    const { workouts, exercises, settings } = data.muscu;
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const macros = dailyMacros(data.sante);
    const weight = weightSeries(data.sante, 90);
    const days = thisWeekDays(workouts, now);
    const last = weight[weight.length - 1];
    const weekAgo = weight[weight.length - 8];
    return {
      year: yearDays(workouts, now),
      weeks: weeks(workouts, 16, now),
      lastWeek: lastWeekSameStageKg(workouts, now),
      days,
      goal: settings?.weeklyGoal ?? 0,
      records: latestRecords(workouts, byId, 5),
      recent: workouts.slice(-5).reverse().map(workoutRow),
      weight,
      weightDelta: last && weekAgo ? last.trend - weekAgo.trend : null,
      kcalAvg: caloriesAvg(macros, now),
      kcalTarget: targets(data.sante)?.kcal ?? null,
      kcalLast: caloriesLastDays(macros, now, 12),
    };
  }, [data, now]);

  const sessionsThisYear = v.year.reduce((n, d) => n + d.sessions, 0);
  const open = (id: string) => (location.hash = `/historique/${id}`);

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader
        title="Bonjour."
        lead={summary(v.days.filter(Boolean).length, v.goal, v.weightDelta)}
        aside={<span className="first-letter:uppercase">{fmtDay(now)}</span>}
      />

      <KpiBand
        weeks={v.weeks}
        lastWeekSameStageKg={v.lastWeek}
        thisWeekDays={v.days}
        weeklyGoal={v.goal}
        weight={v.weight}
        caloriesAvg={v.kcalAvg}
        caloriesTarget={v.kcalTarget}
        caloriesLast={v.kcalLast}
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
        <Panel title="Volume par semaine" aside="16 dernières semaines">
          <WeeklyVolume weeks={v.weeks} />
        </Panel>
        <Panel title="Records récents">
          {v.records.length ? (
            <RecordsList records={v.records} now={now} />
          ) : (
            <p className="text-[15px] text-ink-2">Les records apparaîtront après quelques séances.</p>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title={`${now.getFullYear()} · ${sessionsThisYear} séance${sessionsThisYear > 1 ? 's' : ''}`}
        aside="Intensité = volume soulevé"
      >
        <YearHeatmap days={v.year} />
      </Panel>

      <div className="mt-6 grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
        <Panel title="Dernières séances">
          <RecentWorkouts rows={v.recent} onOpen={open} />
        </Panel>
        <Panel title="Poids · 90 jours" aside={v.weight.length ? <WeightLegend /> : undefined}>
          {v.weight.length ? (
            <WeightChart points={v.weight} />
          ) : (
            <p className="text-[15px] text-ink-2">Aucune pesée sur les 90 derniers jours.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function WeightLegend() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex items-center gap-1.5">
        <span className="h-[2px] w-3.5 rounded-full bg-sante" /> Tendance
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-[6px] w-[6px] rounded-full bg-sante/50" /> Pesées
      </span>
    </span>
  );
}
