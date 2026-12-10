import { Search, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { performedSets, workoutVolume, workoutWorkingSetCount } from '@/lib/metrics';
import type { SetType, Workout, WorkoutSet } from '@/types/domain';
import { PageHeader } from '~/components/PageHeader';
import { useDash } from '~/data/DataProvider';
import { cx, fmt, fmt1, fmtDay, fmtShort } from '~/lib';

const TYPE_LABEL: Record<SetType, string | null> = {
  normale: null,
  echauffement: 'Échauffement',
  drop: 'Dégressive',
  echec: 'Échec',
  myo: 'Myo',
};

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

/** L'identifiant de seance porte par l'adresse : #/historique/<id>. */
function hashId(): string | null {
  const [, id] = location.hash.replace(/^#\/?/, '').split('/');
  return id ? decodeURIComponent(id) : null;
}

export default function HistoriquePage() {
  const data = useDash();
  const { workouts, exercises } = data.muscu;
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const [query, setQuery] = useState('');
  const [routine, setRoutine] = useState('');
  const [selected, setSelected] = useState<string | null>(hashId);

  useEffect(() => {
    const on = () => setSelected(hashId());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const names = useMemo(() => [...new Set(workouts.map((w) => w.name || 'Séance libre'))].sort(), [workouts]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...workouts]
      .reverse()
      .filter((w) => !routine || (w.name || 'Séance libre') === routine)
      .filter(
        (w) =>
          !q ||
          (w.name || '').toLowerCase().includes(q) ||
          w.entries.some((e) => byId.get(e.exerciseId)?.name.toLowerCase().includes(q)),
      );
  }, [workouts, query, routine, byId]);

  const groups = useMemo(() => {
    const out: Array<{ month: string; items: Workout[] }> = [];
    for (const w of list) {
      const month = MONTH.format(new Date(w.startedAt));
      const last = out[out.length - 1];
      if (last?.month === month) last.items.push(w);
      else out.push({ month, items: [w] });
    }
    return out;
  }, [list]);

  const current = workouts.find((w) => w.id === selected) ?? list[0] ?? null;
  const total = workouts.reduce((s, w) => s + workoutVolume(w), 0);
  const firstDate = workouts[0] ? new Date(workouts[0].startedAt) : null;

  const open = (id: string) => {
    history.replaceState(null, '', `#/historique/${encodeURIComponent(id)}`);
    setSelected(id);
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-10 pb-16 pt-12">
      <PageHeader
        title="Historique."
        lead={
          firstDate
            ? `${workouts.length} séances et ${fmt(total / 1000)} tonnes soulevées depuis le ${fmtShort(firstDate)} ${firstDate.getFullYear()}.`
            : 'Tes séances apparaîtront ici.'
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start gap-6">
        <section className="glass flex max-h-[calc(100vh-120px)] flex-col p-5" aria-label="Séances">
          <div className="mb-4 flex gap-3">
            <label className="relative block flex-1">
              <span className="sr-only">Rechercher une séance ou un mouvement</span>
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Séance ou mouvement"
                className="field !h-11 !pl-10"
              />
            </label>
            <label className="block w-[46%]">
              <span className="sr-only">Filtrer par séance</span>
              <select value={routine} onChange={(e) => setRoutine(e.target.value)} className="field !h-11">
                <option value="">Toutes les séances</option>
                {names.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="-mx-2 flex-1 overflow-y-auto px-2">
            {groups.map((g) => (
              <div key={g.month} className="mb-4">
                <h2 className="mb-1 px-3 text-[13px] font-semibold text-ink-2 first-letter:uppercase">{g.month}</h2>
                <ul>
                  {g.items.map((w) => {
                    const active = w.id === current?.id;
                    const prs = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.prKinds?.length).length, 0);
                    return (
                      <li key={w.id}>
                        <button
                          type="button"
                          onClick={() => open(w.id)}
                          aria-pressed={active}
                          className={cx(
                            'grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors',
                            active ? 'bg-glass/60 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.6)]' : 'hover:bg-glass/30',
                          )}
                        >
                          <span className="text-[13px] text-ink-2 first-letter:uppercase">{fmtShort(new Date(w.startedAt))}</span>
                          <span className="truncate text-[14px] font-semibold text-ink">
                            {w.name || 'Séance libre'}
                            {prs > 0 && <Trophy size={13} className="ml-1.5 inline text-pr" aria-label={`${prs} records`} />}
                          </span>
                          <span className="num text-[13px] text-ink-2">{fmt(workoutVolume(w))} kg</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {list.length === 0 && <p className="px-3 py-2 text-[14px] text-ink-2">Aucune séance ne correspond.</p>}
          </div>
        </section>

        {current ? <WorkoutDetail workout={current} names={byId} /> : null}
      </div>
    </div>
  );
}

function WorkoutDetail({ workout: w, names }: { workout: Workout; names: Map<string, { name: string }> }) {
  const volume = workoutVolume(w);
  return (
    <article className="glass sticky top-5 p-7" aria-label={w.name}>
      <p className="text-[14px] text-ink-2 first-letter:uppercase">{fmtDay(new Date(w.startedAt))}</p>
      <h2 className="mt-1 font-display text-[32px] font-bold leading-tight tracking-[-0.03em]">{w.name || 'Séance libre'}</h2>
      <dl className="mt-5 grid grid-cols-3 gap-6 border-b border-rim/35 pb-6 dark:border-rim/10">
        <Fig label="Durée" value={w.durationSec ? `${Math.round(w.durationSec / 60)} min` : '—'} />
        <Fig label="Séries" value={String(workoutWorkingSetCount(w))} />
        <Fig label="Volume" value={`${fmt(volume)} kg`} />
      </dl>
      {w.notes && <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{w.notes}</p>}
      <ol className="mt-2">
        {[...w.entries]
          .sort((a, b) => a.order - b.order)
          .map((e) => {
            const sets = performedSets(e);
            if (sets.length === 0) return null;
            return (
              <li key={e.id} className="border-b border-rim/35 py-5 last:border-b-0 dark:border-rim/10">
                <h3 className="text-[16px] font-semibold text-ink">{names.get(e.exerciseId)?.name ?? 'Mouvement supprimé'}</h3>
                <table className="mt-3 w-full text-[14px]">
                  <thead className="sr-only">
                    <tr>
                      <th>Série</th>
                      <th>Charge et répétitions</th>
                      <th>RPE</th>
                      <th>Records</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sets.map((s, i) => (
                      <SetRow key={s.id} set={s} index={i} />
                    ))}
                  </tbody>
                </table>
                {e.notes && <p className="mt-2 text-[13px] text-ink-2">{e.notes}</p>}
              </li>
            );
          })}
      </ol>
    </article>
  );
}

function SetRow({ set: s, index }: { set: WorkoutSet; index: number }) {
  const type = TYPE_LABEL[s.type];
  const failure = s.toFailure || s.type === 'echec';
  return (
    <tr className="h-8">
      <td className="w-10 text-ink-3">
        <span className="num">{index + 1}</span>
      </td>
      <td className="num font-semibold text-ink">
        {s.weightKg !== null ? `${fmt1(s.weightKg)} kg` : 'Poids du corps'} × {s.reps ?? '—'}
        {type && s.type !== 'echec' && <span className="ml-2 text-[12px] font-medium text-ink-2">{type}</span>}
        {failure && <span className="ml-2 text-[12px] font-medium text-ink-2">À l’échec</span>}
      </td>
      <td className="num w-20 text-right text-ink-2">{s.rpe !== null ? `RPE ${fmt1(s.rpe)}` : ''}</td>
      <td className="w-16 text-right">
        {s.prKinds?.length ? (
          <span className="inline-flex h-5 items-center rounded-full bg-pr/15 px-2 text-[11px] font-bold text-pr">PR</span>
        ) : null}
      </td>
    </tr>
  );
}

function Fig({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] font-medium text-ink-2">{label}</dt>
      <dd className="num mt-1 font-display text-[24px] font-bold tracking-[-0.03em] text-ink">{value}</dd>
    </div>
  );
}
