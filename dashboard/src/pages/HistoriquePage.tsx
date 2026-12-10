import { ArrowLeftRight, Search, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { performedSets, workoutVolume, workoutWorkingSetCount } from '@/lib/metrics';
import type { SetType, Workout, WorkoutSet } from '@/types/domain';
import { PageHeader } from '~/components/PageHeader';
import { Select } from '~/components/Select';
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
  const [compare, setCompare] = useState<string | null>(null);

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
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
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
            <Select
              label="Filtrer par séance"
              value={routine}
              onChange={setRoutine}
              groups={[{ options: [{ value: '', label: 'Toutes les séances' }, ...names.map((n) => ({ value: n, label: n }))] }]}
              size="lg"
              className="w-[46%]"
            />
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

        {current && compare !== null ? (
          <CompareView
            a={current}
            b={workouts.find((w) => w.id === compare) ?? null}
            workouts={workouts}
            names={byId}
            onPick={setCompare}
            onClose={() => setCompare(null)}
          />
        ) : current ? (
          <WorkoutDetail
            workout={current}
            names={byId}
            onCompare={() => {
              // Par defaut : la seance precedente du meme nom, sinon la precedente tout court.
              const before = workouts.filter((w) => w.startedAt < current.startedAt);
              const same = [...before].reverse().find((w) => (w.name || '') === (current.name || ''));
              setCompare(same?.id ?? before[before.length - 1]?.id ?? '');
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function WorkoutDetail({
  workout: w,
  names,
  onCompare,
}: {
  workout: Workout;
  names: Map<string, { name: string }>;
  onCompare: () => void;
}) {
  const volume = workoutVolume(w);
  return (
    <article className="glass sticky top-5 p-7" aria-label={w.name}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-[14px] text-ink-2 first-letter:uppercase">{fmtDay(new Date(w.startedAt))}</p>
        <button type="button" className="pill -mt-1" onClick={onCompare}>
          <ArrowLeftRight size={15} aria-hidden /> Comparer
        </button>
      </div>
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

/* ---------------------------------------------------------- comparer --- */

interface Line {
  sets: number;
  volume: number;
  best: WorkoutSet | null;
}

function linesOf(w: Workout): Map<string, Line> {
  const out = new Map<string, Line>();
  for (const e of [...w.entries].sort((a, b) => a.order - b.order)) {
    const sets = performedSets(e).filter((s) => s.type !== 'echauffement');
    if (!sets.length) continue;
    const prev = out.get(e.exerciseId) ?? { sets: 0, volume: 0, best: null };
    for (const s of sets) {
      prev.sets += 1;
      prev.volume += (s.weightKg ?? 0) * (s.reps ?? 0);
      const b = prev.best;
      if (!b || (s.weightKg ?? 0) > (b.weightKg ?? 0) || ((s.weightKg ?? 0) === (b.weightKg ?? 0) && (s.reps ?? 0) > (b.reps ?? 0)))
        prev.best = s;
    }
    out.set(e.exerciseId, prev);
  }
  return out;
}

const setLabel = (s: WorkoutSet | null) => (s ? `${s.weightKg !== null ? `${fmt1(s.weightKg)} kg` : 'PDC'} × ${s.reps ?? '—'}` : '—');

function Delta({ a, b, unit = '' }: { a: number; b: number; unit?: string }) {
  const d = a - b;
  if (!b || Math.abs(d) < 0.05) return <span className="text-ink-3">=</span>;
  return (
    <span className={cx('num font-semibold', d > 0 ? 'text-up' : 'text-ink-2')}>
      {d > 0 ? '+' : '−'}
      {fmt(Math.abs(d))}
      {unit}
    </span>
  );
}

/**
 * Deux seances cote a cote : la selectionnee (a gauche) et une autre, par
 * defaut la precedente du meme nom. Mouvement par mouvement : meilleure serie
 * et volume, avec l'ecart.
 */
function CompareView({
  a,
  b,
  workouts,
  names,
  onPick,
  onClose,
}: {
  a: Workout;
  b: Workout | null;
  workouts: Workout[];
  names: Map<string, { name: string }>;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const la = linesOf(a);
  const lb = b ? linesOf(b) : new Map<string, Line>();
  const ids = [...la.keys(), ...[...lb.keys()].filter((k) => !la.has(k))];
  const options = [...workouts]
    .reverse()
    .filter((w) => w.id !== a.id)
    .slice(0, 120)
    .map((w) => ({ value: w.id, label: `${fmtShort(new Date(w.startedAt))} ${new Date(w.startedAt).getFullYear()} · ${w.name || 'Séance libre'}` }));
  const va = workoutVolume(a);
  const vb = b ? workoutVolume(b) : 0;

  return (
    <article className="glass sticky top-5 max-h-[calc(100vh-40px)] overflow-y-auto p-7" aria-label="Comparaison de deux séances">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-[26px] font-bold tracking-[-0.03em]">Comparaison</h2>
        <button type="button" className="pill" onClick={onClose}>
          <X size={15} aria-hidden /> Fermer
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div className="rounded-[18px] bg-glass/40 px-4 py-3 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.4)]">
          <p className="text-[12px] text-ink-2 first-letter:uppercase">{fmtDay(new Date(a.startedAt))}</p>
          <p className="truncate text-[16px] font-semibold text-ink">{a.name || 'Séance libre'}</p>
        </div>
        <Select
          label="Séance à comparer"
          value={b?.id ?? ''}
          onChange={onPick}
          groups={[{ options }]}
          placeholder="Choisir une séance…"
          searchable
          size="lg"
        />
      </div>

      {b ? (
        <table className="mt-6 w-full text-[14px]">
          <thead>
            <tr className="text-left text-[12px] font-medium text-ink-2">
              <th className="pb-2 font-medium">Mouvement</th>
              <th className="pb-2 text-right font-medium">Cette séance</th>
              <th className="pb-2 text-right font-medium">L’autre</th>
              <th className="w-20 pb-2 text-right font-medium">Écart</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rim/35 dark:divide-rim/10">
            <tr>
              <td className="py-3 font-semibold text-ink">Volume total</td>
              <td className="num py-3 text-right font-semibold">{fmt(va)} kg</td>
              <td className="num py-3 text-right text-ink-2">{fmt(vb)} kg</td>
              <td className="py-3 text-right">
                <Delta a={va} b={vb} unit=" kg" />
              </td>
            </tr>
            <tr>
              <td className="py-3 font-semibold text-ink">Séries</td>
              <td className="num py-3 text-right font-semibold">{workoutWorkingSetCount(a)}</td>
              <td className="num py-3 text-right text-ink-2">{workoutWorkingSetCount(b)}</td>
              <td className="py-3 text-right">
                <Delta a={workoutWorkingSetCount(a)} b={workoutWorkingSetCount(b)} />
              </td>
            </tr>
            {ids.map((id) => {
              const x = la.get(id);
              const y = lb.get(id);
              return (
                <tr key={id}>
                  <td className="py-3">
                    <span className="block font-semibold text-ink">{names.get(id)?.name ?? 'Mouvement supprimé'}</span>
                    <span className="text-[12px] text-ink-2">Meilleure série · volume</span>
                  </td>
                  <td className="num py-3 text-right">
                    <span className="block font-semibold text-ink">{setLabel(x?.best ?? null)}</span>
                    <span className="text-[12px] text-ink-2">{x ? `${fmt(x.volume)} kg` : 'absent'}</span>
                  </td>
                  <td className="num py-3 text-right text-ink-2">
                    <span className="block">{setLabel(y?.best ?? null)}</span>
                    <span className="text-[12px]">{y ? `${fmt(y.volume)} kg` : 'absent'}</span>
                  </td>
                  <td className="py-3 text-right">{x && y ? <Delta a={x.volume} b={y.volume} unit=" kg" /> : <span className="text-ink-3">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="mt-6 text-[15px] text-ink-2">Choisis une séance à mettre en face.</p>
      )}
    </article>
  );
}
