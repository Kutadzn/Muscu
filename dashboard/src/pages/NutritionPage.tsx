import { useMemo, useState } from 'react';
import { projectGoal, trendStats } from '@nutrition/lib/trend';
import { MEASUREMENT_LABEL } from '@nutrition/types/weight';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { Segmented } from '~/components/Segmented';
import { TimeChart } from '~/charts/TimeChart';
import { WeightChart } from '~/charts/WeightChart';
import { useDash } from '~/data/DataProvider';
import { addDays, caloriesAvg, dailyMacros, dayKey, parseKey, targets, weightSeries } from '~/data/derive';
import { cx, fmt, fmt1, fmtDay, fmtShort } from '~/lib';
import { WeightLegend } from './AccueilPage';

type Span = '30' | '90' | '180';
const SPANS: Array<{ value: Span; label: string }> = [
  { value: '30', label: '30 jours' },
  { value: '90', label: '90 jours' },
  { value: '180', label: '6 mois' },
];

export default function NutritionPage() {
  const data = useDash();
  const { sante } = data;
  const now = useMemo(() => new Date(), [data]);
  const [span, setSpan] = useState<Span>('90');
  const days = Number(span);

  const macros = useMemo(() => dailyMacros(sante), [sante]);
  const goal = targets(sante);
  const weight = useMemo(() => weightSeries(sante, days), [sante, days]);
  const stats = useMemo(() => trendStats(sante.weights), [sante]);
  const projection = useMemo(
    () => (sante.profile?.goalWeightKg ? projectGoal(sante.weights, sante.profile.goalWeightKg) : null),
    [sante],
  );

  const kcal = Array.from({ length: Math.min(days, 60) }, (_, i) => {
    const d = addDays(now, -(Math.min(days, 60) - i));
    return { at: d, value: Math.round(macros.get(dayKey(d))?.kcal ?? 0) };
  });

  // Moyennes des 7 derniers jours complets saisis : calories et macros.
  const week = Array.from({ length: 7 }, (_, i) => macros.get(dayKey(addDays(now, -(i + 1))))).filter(
    (m): m is NonNullable<typeof m> => !!m && m.kcal > 0,
  );
  const avg = (k: 'kcal' | 'protein' | 'carbs' | 'fat') =>
    week.length ? week.reduce((s, m) => s + m[k], 0) / week.length : null;
  const kcalAvg = caloriesAvg(macros, now);
  const logged = week.length;

  const rate = stats.weeklyKgPerWeek;
  const lead =
    kcalAvg !== null
      ? `${fmt(kcalAvg)} kcal par jour en moyenne sur la semaine${goal ? `, pour une cible de ${fmt(goal.kcal)}` : ''}.${
          rate !== null ? ` Le poids ${rate < 0 ? 'baisse' : 'monte'} de ${fmt1(Math.abs(rate))} kg par semaine.` : ''
        }`
      : 'Aucun repas saisi ces 7 derniers jours.';

  const latestMeasures = useMemo(() => {
    const byType = new Map<string, { label: string; value: number; date: string; first: number }>();
    for (const m of [...sante.measurements].sort((a, b) => a.date.localeCompare(b.date))) {
      const k = m.type === 'custom' ? `custom:${m.customLabel ?? ''}` : m.type;
      const prev = byType.get(k);
      byType.set(k, {
        label: m.type === 'custom' ? (m.customLabel ?? 'Autre') : MEASUREMENT_LABEL[m.type],
        value: m.value,
        date: m.date,
        first: prev?.first ?? m.value,
      });
    }
    return [...byType.values()];
  }, [sante.measurements]);

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
      <PageHeader
        title="Nutrition."
        lead={lead}
        aside={<Segmented label="Période" value={span} options={SPANS} onChange={setSpan} />}
      />

      <div className="glass grid grid-cols-4">
        <Fig label="Calories · 7 jours" value={kcalAvg !== null ? fmt(kcalAvg) : '—'} unit="kcal" hint={goal ? `Cible ${fmt(goal.kcal)}` : undefined} />
        <Fig
          label="Protéines · 7 jours"
          value={avg('protein') !== null ? fmt(avg('protein')!) : '—'}
          unit="g"
          hint={goal ? `Cible ${fmt(goal.protein)} g` : undefined}
        />
        <Fig
          label="Poids · tendance"
          value={weight.length ? fmt1(weight[weight.length - 1]!.trend) : '—'}
          unit="kg"
          hint={rate !== null ? `${rate < 0 ? '−' : '+'}${fmt1(Math.abs(rate))} kg / semaine` : 'Pas assez de pesées'}
        />
        <Fig
          label="Objectif"
          value={projection ? fmt1(projection.goalKg) : '—'}
          unit={projection ? 'kg' : undefined}
          hint={
            !projection
              ? 'Aucun poids cible'
              : projection.reached
                ? 'Atteint'
                : projection.etaDate
                  ? `Vers le ${fmtShort(parseKey(projection.etaDate))} · encore ${fmt1(projection.remainingKg)} kg`
                  : `Encore ${fmt1(projection.remainingKg)} kg · tendance à l’opposé`
          }
          last
        />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6">
        <Panel title="Calories par jour" aside={`${Math.min(days, 60)} derniers jours`}>
          {kcal.some((p) => p.value > 0) ? (
            <TimeChart
              points={kcal}
              color="rgb(var(--sante))"
              mode="bars"
              target={goal?.kcal ?? null}
              height={280}
              format={(v) => `${fmt(v)} kcal`}
              label={(p) => (p.value > 0 ? fmtDay(p.at) : `${fmtDay(p.at)} · rien de saisi`)}
              ariaLabel="Calories consommées par jour"
            />
          ) : (
            <p className="text-[15px] text-ink-2">Aucun repas saisi sur la période.</p>
          )}
        </Panel>
        <Panel title="Macros · 7 jours" aside={logged ? `${logged} jour${logged > 1 ? 's' : ''} saisi${logged > 1 ? 's' : ''}` : undefined}>
          {logged ? (
            <ul className="flex flex-col gap-5">
              <Macro label="Protéines" value={avg('protein')!} target={goal?.protein} />
              <Macro label="Glucides" value={avg('carbs')!} target={goal?.carbs} />
              <Macro label="Lipides" value={avg('fat')!} target={goal?.fat} />
            </ul>
          ) : (
            <p className="text-[15px] text-ink-2">Aucun repas saisi ces 7 derniers jours.</p>
          )}
        </Panel>
      </div>

      <div className={cx('mt-6 grid gap-6', latestMeasures.length ? 'grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : 'grid-cols-1')}>
        <Panel title="Poids" aside={weight.length ? <WeightLegend /> : undefined}>
          {weight.length ? (
            <WeightChart points={weight} />
          ) : (
            <p className="text-[15px] text-ink-2">Aucune pesée sur la période.</p>
          )}
        </Panel>
        {latestMeasures.length > 0 && (
          <Panel title="Mensurations">
            <ul className="divide-y divide-rim/35 dark:divide-rim/10">
              {latestMeasures.map((m) => {
                const d = m.value - m.first;
                return (
                  <li key={m.label} className="flex items-baseline justify-between py-3">
                    <span>
                      <span className="block text-[14px] font-semibold text-ink">{m.label}</span>
                      <span className="text-[12px] text-ink-3">{fmtShort(parseKey(m.date))}</span>
                    </span>
                    <span className="text-right">
                      <span className="num block font-display text-[18px] font-bold">{fmt1(m.value)} cm</span>
                      {d !== 0 && (
                        <span className="num text-[12px] text-ink-2">
                          {d < 0 ? '−' : '+'}
                          {fmt1(Math.abs(d))} cm depuis le début
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Fig({ label, value, unit, hint, last }: { label: string; value: string; unit?: string; hint?: string; last?: boolean }) {
  return (
    <div className={cx('px-7 pb-6 pt-7', !last && 'border-r border-rim/35 dark:border-rim/10')}>
      <p className="mb-3 text-[14px] font-medium text-ink-2">{label}</p>
      <p className="num font-display text-[42px] font-bold leading-none tracking-[-0.04em]">
        {value}
        {unit && <span className="ml-1.5 text-[18px] font-semibold tracking-normal text-ink-3">{unit}</span>}
      </p>
      {hint && <p className="mt-2 text-[13px] font-medium text-ink-2">{hint}</p>}
    </div>
  );
}

/** Une macro face a sa cible : la jauge s'arrete a la cible, le depassement se lit dans le chiffre. */
function Macro({ label, value, target }: { label: string; value: number; target?: number }) {
  const ratio = target ? Math.min(1, value / target) : 1;
  return (
    <li>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[14px] font-semibold text-ink">{label}</span>
        <span className="num text-[14px] text-ink-2">
          <span className="font-semibold text-ink">{fmt(value)} g</span>
          {target ? ` / ${fmt(target)} g` : ''}
        </span>
      </div>
      <span className="block h-3 overflow-hidden rounded-full bg-ink/[0.07]">
        <span className="block h-full rounded-full bg-sante" style={{ width: `${ratio * 100}%` }} />
      </span>
    </li>
  );
}
