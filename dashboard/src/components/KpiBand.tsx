import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Sparkline } from '~/charts/Sparkline';
import type { WeekStat, WeightPoint } from '~/data/derive';
import { cx, fmt, fmt1 } from '~/lib';

export interface KpiInput {
  weeks: WeekStat[];
  lastWeekSameStageKg: number;
  thisWeekDays: boolean[];
  weeklyGoal: number;
  weight: WeightPoint[];
  caloriesAvg: number | null;
  caloriesTarget: number | null;
  caloriesLast: number[];
}

/** Les quatre chiffres de la semaine, sur une seule lame de verre. */
export function KpiBand(k: KpiInput) {
  const current = k.weeks[k.weeks.length - 1];
  const volumeDelta =
    current && k.lastWeekSameStageKg > 0 ? (current.volumeKg - k.lastWeekSameStageKg) / k.lastWeekSameStageKg : null;
  const sessions = k.thisWeekDays.filter(Boolean).length;
  const todayIndex = (new Date().getDay() + 6) % 7;

  const last = k.weight[k.weight.length - 1];
  const weekAgo = k.weight[k.weight.length - 8];
  const weightDelta = last && weekAgo ? last.trend - weekAgo.trend : null;
  const weightSpark =
    k.weight.length >= 14
      ? Array.from({ length: 12 }, (_, i) => k.weight[Math.max(0, k.weight.length - 1 - (11 - i) * 7)]!.trend)
      : null;

  return (
    <div className="glass grid grid-cols-4">
      <Stat label="Séances cette semaine">
        <Value>
          {sessions}
          {k.weeklyGoal > 0 && <span className="ml-1 text-[24px] text-ink-3">/ {k.weeklyGoal}</span>}
        </Value>
        <div className="mt-auto flex gap-1.5 pt-4" aria-label={`${sessions} séances cette semaine`}>
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                className={cx(
                  'h-2 w-full rounded-full',
                  k.thisWeekDays[i] ? 'bg-muscu' : i <= todayIndex ? 'bg-ink/15' : 'bg-ink/[0.07]',
                )}
              />
              <span className={cx('text-[11px] font-medium', i === todayIndex ? 'text-ink' : 'text-ink-3')}>{d}</span>
            </div>
          ))}
        </div>
      </Stat>

      <Stat label="Volume cette semaine">
        <Value>
          {fmt(current?.volumeKg ?? 0)}
          <Unit>kg</Unit>
        </Value>
        {volumeDelta !== null ? (
          <Delta good={volumeDelta >= 0} down={volumeDelta < 0}>
            {volumeDelta >= 0 ? '+' : '−'}
            {Math.abs(Math.round(volumeDelta * 100))}&nbsp;% vs semaine passée
          </Delta>
        ) : (
          <Hint>Rien à comparer avec la semaine passée</Hint>
        )}
        {k.weeks.length >= 13 && (
          <Sparkline values={k.weeks.slice(-13, -1).map((w) => w.volumeKg)} color="rgb(var(--muscu))" />
        )}
      </Stat>

      <Stat label="Poids · tendance">
        {last ? (
          <>
            <Value>
              {fmt1(last.trend)}
              <Unit>kg</Unit>
            </Value>
            {weightDelta !== null ? (
              <Delta good={weightDelta <= 0} down={weightDelta < 0}>
                {weightDelta < 0 ? '−' : '+'}
                {fmt1(Math.abs(weightDelta))} kg en 7 jours
              </Delta>
            ) : (
              <Hint>Pas encore assez de pesées</Hint>
            )}
            {weightSpark && <Sparkline values={weightSpark} color="rgb(var(--sante))" />}
          </>
        ) : (
          <>
            <Value>—</Value>
            <Hint>Aucune pesée sur 90 jours</Hint>
          </>
        )}
      </Stat>

      <Stat label="Calories · moyenne 7 jours" last>
        <Value>
          {k.caloriesAvg !== null ? fmt(k.caloriesAvg) : '—'}
          {k.caloriesAvg !== null && <Unit>kcal</Unit>}
        </Value>
        <Hint>{k.caloriesTarget ? `Cible ${fmt(k.caloriesTarget)} kcal` : 'Aucune cible définie'}</Hint>
        {k.caloriesLast.some((v) => v > 0) && <CaloriesMeter values={k.caloriesLast} target={k.caloriesTarget} />}
      </Stat>
    </div>
  );
}

function Stat({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <div className={cx('flex flex-col px-7 pb-6 pt-7', !last && 'border-r border-rim/35 dark:border-rim/10')}>
      <p className="mb-3 text-[14px] font-medium text-ink-2">{label}</p>
      {children}
    </div>
  );
}

function Value({ children }: { children: ReactNode }) {
  return <p className="num font-display text-[46px] font-bold leading-none tracking-[-0.04em]">{children}</p>;
}

function Unit({ children }: { children: ReactNode }) {
  return <span className="ml-1.5 text-[18px] font-semibold tracking-normal text-ink-3">{children}</span>;
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="mb-3 mt-1.5 text-[13px] font-medium text-ink-2">{children}</p>;
}

function Delta({ good, down, children }: { good: boolean; down?: boolean; children: ReactNode }) {
  const Icon = down ? ArrowDownRight : ArrowUpRight;
  return (
    <p className={cx('mb-3 mt-1.5 flex items-center gap-1 text-[13px] font-semibold', good ? 'text-up' : 'text-ink-2')}>
      <Icon size={15} strokeWidth={2.6} aria-hidden />
      <span className="num">{children}</span>
    </p>
  );
}

/** Les derniers jours de calories contre la cible : barres fines, la cible en filet. */
function CaloriesMeter({ values, target }: { values: number[]; target: number | null }) {
  const logged = values.filter((v) => v > 0);
  const max = Math.max(...logged, target ?? 0) * 1.04;
  const min = Math.min(...logged) * 0.9;
  const h = (v: number) => (v <= 0 ? 0 : ((v - min) / (max - min || 1)) * 100);
  return (
    <div className="relative mt-auto flex h-9 items-end gap-[3px]" aria-hidden>
      {target !== null && (
        <span className="absolute inset-x-0 border-t border-ink/40" style={{ bottom: `${h(target)}%` }} />
      )}
      {values.map((v, i) => (
        <span
          key={i}
          className={cx('flex-1 rounded-t-[3px]', i === values.length - 1 ? 'bg-sante' : 'bg-sante/35')}
          style={{ height: `${Math.max(v > 0 ? 6 : 0, h(v))}%` }}
        />
      ))}
    </div>
  );
}
