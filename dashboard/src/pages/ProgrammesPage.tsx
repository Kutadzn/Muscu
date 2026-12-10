import { ArrowDown, ArrowUp, History, LoaderCircle, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_ORDER } from '@/data/seedExercises';
import type { Exercise, Routine, RoutineFolder, RoutineItem, RoutineSet, SetType } from '@/types/domain';
import { PageHeader } from '~/components/PageHeader';
import { Panel } from '~/components/Section';
import { useData, useDash } from '~/data/DataProvider';
import { ConflictError, listVersions, SchemaError, type SavedVersion } from '~/data/remote';
import { cx, fmtAgo, fmtDay } from '~/lib';

const SET_TYPES: Array<{ value: SetType; label: string }> = [
  { value: 'normale', label: 'Normale' },
  { value: 'echauffement', label: 'Échauffement' },
  { value: 'drop', label: 'Dégressive' },
  { value: 'myo', label: 'Myo' },
];

const uid = () => crypto.randomUUID();
const clone = <T,>(v: T): T => structuredClone(v);
const num = (s: string): number | null => {
  const n = Number(s.replace(',', '.'));
  return s.trim() === '' || !Number.isFinite(n) || n < 0 ? null : n;
};

type Message = { tone: 'ok' | 'error'; text: string; reload?: boolean } | null;

export default function ProgrammesPage() {
  const data = useDash();
  const { saveProgram, reload } = useData();
  const { exercises } = data.muscu;

  const [routines, setRoutines] = useState<Routine[]>(() => clone(data.muscu.routines));
  const [folders, setFolders] = useState<RoutineFolder[]>(() => clone(data.muscu.folders));
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const dirty = touched.size > 0;

  // Nouvelles donnees lues (Actualiser, retour sur l'onglet) : on ne les
  // applique que si rien n'est en cours d'edition.
  useEffect(() => {
    if (dirty) return;
    setRoutines(clone(data.muscu.routines));
    setFolders(clone(data.muscu.folders));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.muscu.routines, data.muscu.folders]);

  // Quitter la page avec des modifications non enregistrees : le navigateur demande.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const grouped = useMemo(() => groupExercises(exercises), [exercises]);

  const sorted = useMemo(() => sortRoutines(routines), [routines]);
  const current = routines.find((r) => r.id === selected) ?? sorted[0] ?? null;

  const edit = (id: string, fn: (r: Routine) => Routine) => {
    setRoutines((rs) => rs.map((r) => (r.id === id ? fn(clone(r)) : r)));
    setTouched((t) => new Set(t).add(id));
    setMessage(null);
  };

  const addRoutine = () => {
    const r: Routine = {
      id: uid(),
      name: 'Nouvelle séance',
      folderId: current?.folderId ?? null,
      items: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastPerformedAt: null,
    };
    setRoutines((rs) => [...rs, r]);
    setTouched((t) => new Set(t).add(r.id));
    setSelected(r.id);
  };

  const removeRoutine = (id: string) => {
    setRoutines((rs) => rs.filter((r) => r.id !== id));
    setTouched((t) => new Set(t).add(id));
    setSelected(null);
  };

  const discard = () => {
    setRoutines(clone(data.muscu.routines));
    setFolders(clone(data.muscu.folders));
    setTouched(new Set());
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const now = Date.now();
    const out = routines.map((r) => (touched.has(r.id) ? { ...r, updatedAt: now } : r));
    try {
      await saveProgram({ routines: out, folders });
      setRoutines(out);
      setTouched(new Set());
      setMessage({
        tone: 'ok',
        text: 'Enregistré. Ton téléphone reprendra cette version à la prochaine ouverture de l’app.',
      });
    } catch (e) {
      if (e instanceof ConflictError)
        setMessage({
          tone: 'error',
          text: 'Le programme a changé sur ton téléphone depuis le chargement. Rien n’a été écrit. Recharge pour repartir de la dernière version : tes modifications ici seront abandonnées.',
          reload: true,
        });
      else if (e instanceof SchemaError)
        setMessage({
          tone: 'error',
          text: 'L’app sur ton téléphone a une version plus récente que ce tableau de bord. Rien n’a été écrit : mets le site à jour avant de modifier les programmes.',
        });
      else setMessage({ tone: 'error', text: `Enregistrement impossible : ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setSaving(false);
    }
  };

  const restore = (v: SavedVersion) => {
    setRoutines(clone(v.routines));
    setFolders(clone(v.folders));
    setTouched(new Set([...v.routines.map((r) => r.id), ...routines.map((r) => r.id)]));
    setSelected(null);
    setMessage({ tone: 'ok', text: 'Version chargée dans l’éditeur. Vérifie-la, puis enregistre pour la remettre en service.' });
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-10 pb-16 pt-12">
      <PageHeader
        title="Programmes."
        lead="Prépare tes séances ici ; ton téléphone les reprend à la prochaine ouverture de l’app."
      />

      {(dirty || message) && (
        <div
          role={message?.tone === 'error' ? 'alert' : 'status'}
          className="glass glass-strong sticky top-5 z-30 mb-6 flex items-center gap-4 !rounded-[22px] px-5 py-3.5"
        >
          <p className={cx('flex-1 text-[14px] leading-snug', message?.tone === 'error' ? 'font-semibold text-sante-ink' : 'text-ink')}>
            {message?.text ?? `${touched.size} séance${touched.size > 1 ? 's' : ''} modifiée${touched.size > 1 ? 's' : ''}, pas encore enregistrée${touched.size > 1 ? 's' : ''}.`}
          </p>
          {message?.reload && (
            <button
              type="button"
              className="pill"
              onClick={() => {
                discard();
                void reload();
              }}
            >
              <RotateCcw size={15} aria-hidden /> Recharger
            </button>
          )}
          {dirty && !message?.reload && (
            <>
              <button type="button" className="pill" onClick={discard} disabled={saving}>
                <X size={15} aria-hidden /> Annuler les modifications
              </button>
              <button type="button" className="pill pill-primary" onClick={() => void save()} disabled={saving}>
                {saving ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <Save size={15} aria-hidden />}
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </>
          )}
          {!dirty && message && (
            <button type="button" aria-label="Fermer le message" className="pill !w-10 justify-center !p-0" onClick={() => setMessage(null)}>
              <X size={15} />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-[300px_minmax(0,1fr)] items-start gap-6">
        <div className="sticky top-5 flex max-h-[calc(100vh-40px)] flex-col gap-6 overflow-y-auto">
          <section className="glass p-5" aria-label="Séances">
            {folderGroups(sorted, folders).map((g) => (
              <div key={g.id ?? 'racine'} className="mb-4 last:mb-0">
                {g.name && <h2 className="mb-1 px-3 text-[13px] font-semibold text-ink-2">{g.name}</h2>}
                <ul>
                  {g.routines.map((r) => {
                    const active = r.id === current?.id;
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(r.id)}
                          aria-pressed={active}
                          className={cx(
                            'flex w-full items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors',
                            active ? 'bg-glass/60 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.6)]' : 'hover:bg-glass/30',
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-semibold text-ink">{r.name || 'Sans nom'}</span>
                            <span className="block text-[12px] text-ink-3">
                              {r.items.length} mouvement{r.items.length > 1 ? 's' : ''}
                              {r.lastPerformedAt ? ` · ${fmtAgo(new Date(r.lastPerformedAt), new Date())}` : ''}
                            </span>
                          </span>
                          {touched.has(r.id) && <span className="h-2 w-2 shrink-0 rounded-full bg-muscu" aria-label="Modifiée" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {routines.length === 0 && <p className="px-3 py-2 text-[14px] text-ink-2">Aucune séance pour l’instant.</p>}
            <button type="button" onClick={addRoutine} className="pill mt-4 w-full justify-center">
              <Plus size={16} aria-hidden /> Nouvelle séance
            </button>
          </section>

          <Versions demo={data.demo} onRestore={restore} />
        </div>

        {current ? (
          <RoutineEditor
            key={current.id}
            routine={current}
            exercises={exerciseById}
            grouped={grouped}
            onChange={(fn) => edit(current.id, fn)}
            onRemove={() => removeRoutine(current.id)}
          />
        ) : (
          <Panel title="Aucune séance">
            <p className="text-[15px] text-ink-2">Crée une première séance avec « Nouvelle séance ».</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ editeur --- */

function RoutineEditor({
  routine: r,
  exercises,
  grouped,
  onChange,
  onRemove,
}: {
  routine: Routine;
  exercises: Map<string, Exercise>;
  grouped: Array<{ label: string; items: Exercise[] }>;
  onChange: (fn: (r: Routine) => Routine) => void;
  onRemove: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const items = [...r.items].sort((a, b) => a.order - b.order);

  const setItems = (fn: (items: RoutineItem[]) => RoutineItem[]) =>
    onChange((x) => ({ ...x, items: fn([...x.items].sort((a, b) => a.order - b.order)).map((it, i) => ({ ...it, order: i })) }));

  const editItem = (id: string, fn: (it: RoutineItem) => RoutineItem) =>
    setItems((list) => list.map((it) => (it.id === id ? fn(it) : it)));

  const move = (index: number, delta: number) =>
    setItems((list) => {
      const next = [...list];
      const [it] = next.splice(index, 1);
      next.splice(index + delta, 0, it!);
      return next;
    });

  const addExercise = (exerciseId: string) => {
    const ex = exercises.get(exerciseId);
    setItems((list) => [
      ...list,
      {
        id: uid(),
        exerciseId,
        restSec: ex?.defaultRestSec ?? 120,
        supersetGroup: null,
        notes: '',
        order: list.length,
        sets: Array.from({ length: 3 }, () => ({
          id: uid(),
          type: 'normale' as const,
          targetWeightKg: null,
          targetReps: 10,
          targetRpe: null,
        })),
      },
    ]);
  };

  return (
    <section className="glass p-7" aria-label={`Séance ${r.name}`}>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <label className="sr-only" htmlFor="routine-name">
            Nom de la séance
          </label>
          <input
            id="routine-name"
            value={r.name}
            onChange={(e) => onChange((x) => ({ ...x, name: e.target.value }))}
            className="w-full rounded-[12px] bg-transparent px-1 font-display text-[32px] font-bold tracking-[-0.03em] text-ink outline-none transition-shadow focus:shadow-[0_0_0_2px_rgb(var(--muscu)/0.7)]"
          />
          <label className="sr-only" htmlFor="routine-description">
            Description
          </label>
          <textarea
            id="routine-description"
            value={r.description ?? ''}
            onChange={(e) => onChange((x) => ({ ...x, description: e.target.value || undefined }))}
            placeholder="Intention, consignes, rappels…"
            rows={2}
            className="field mt-3 !h-auto resize-y !py-3 leading-relaxed"
          />
        </div>
        {confirmDelete ? (
          <div className="flex gap-2 pt-1">
            <button type="button" className="pill" onClick={() => setConfirmDelete(false)}>
              Garder
            </button>
            <button type="button" className="pill !bg-sante/85 text-white" onClick={onRemove}>
              <Trash2 size={15} aria-hidden /> Supprimer la séance
            </button>
          </div>
        ) : (
          <button type="button" className="pill mt-1 text-ink-2" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} aria-hidden /> Supprimer
          </button>
        )}
      </div>

      <ol className="mt-6 flex flex-col gap-4">
        {items.map((it, index) => {
          const ex = exercises.get(it.exerciseId);
          return (
            <li key={it.id} className="rounded-[22px] bg-glass/30 p-5 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.35)]">
              <div className="flex items-center gap-3">
                <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muscu/15 text-[13px] font-bold text-muscu-ink">
                  {index + 1}
                </span>
                <label className="sr-only" htmlFor={`ex-${it.id}`}>
                  Mouvement
                </label>
                <select
                  id={`ex-${it.id}`}
                  value={it.exerciseId}
                  onChange={(e) => editItem(it.id, (x) => ({ ...x, exerciseId: e.target.value }))}
                  className="field !h-10 flex-1 font-semibold"
                >
                  {!ex && <option value={it.exerciseId}>Mouvement supprimé</option>}
                  <ExerciseOptions grouped={grouped} />
                </select>
                <label className="flex items-center gap-2 text-[13px] text-ink-2">
                  Repos
                  <input
                    type="number"
                    min={0}
                    step={15}
                    value={it.restSec}
                    onChange={(e) => editItem(it.id, (x) => ({ ...x, restSec: num(e.target.value) ?? 0 }))}
                    className="field num !h-10 !w-20 !px-3 text-right"
                  />
                  s
                </label>
                <div className="flex gap-1">
                  <IconButton label="Monter" disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp size={15} />
                  </IconButton>
                  <IconButton label="Descendre" disabled={index === items.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDown size={15} />
                  </IconButton>
                  <IconButton label="Retirer le mouvement" onClick={() => setItems((list) => list.filter((x) => x.id !== it.id))}>
                    <X size={15} />
                  </IconButton>
                </div>
              </div>
              {it.supersetGroup && <p className="mt-2 pl-11 text-[12px] font-medium text-ink-2">Enchaîné en superset</p>}

              <table className="mt-4 w-full text-[14px]">
                <thead>
                  <tr className="text-left text-[12px] font-medium text-ink-2">
                    <th className="w-11 pb-2 pl-2 font-medium">Série</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Charge (kg)</th>
                    <th className="pb-2 font-medium">Répétitions</th>
                    <th className="pb-2 font-medium">RPE visé</th>
                    <th className="pb-2 font-medium">À l’échec</th>
                    <th className="w-10 pb-2">
                      <span className="sr-only">Retirer</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {it.sets.map((s, si) => {
                    const setEdit = (fn: (s: RoutineSet) => RoutineSet) =>
                      editItem(it.id, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === s.id ? fn(y) : y)) }));
                    return (
                      <tr key={s.id}>
                        <td className="num py-1 pl-2 text-ink-3">{si + 1}</td>
                        <td className="py-1 pr-2">
                          <select
                            aria-label={`Type de la série ${si + 1}`}
                            value={s.type === 'echec' ? 'normale' : s.type}
                            onChange={(e) => setEdit((y) => ({ ...y, type: e.target.value as SetType }))}
                            className="field !h-9 !px-3 text-[14px]"
                          >
                            {SET_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <NumCell label={`Charge de la série ${si + 1}`} value={s.targetWeightKg} step={2.5} onChange={(v) => setEdit((y) => ({ ...y, targetWeightKg: v }))} />
                        <NumCell label={`Répétitions de la série ${si + 1}`} value={s.targetReps} step={1} onChange={(v) => setEdit((y) => ({ ...y, targetReps: v === null ? null : Math.round(v) }))} />
                        <NumCell label={`RPE de la série ${si + 1}`} value={s.targetRpe} step={0.5} max={10} onChange={(v) => setEdit((y) => ({ ...y, targetRpe: v }))} />
                        <td className="py-1">
                          <input
                            type="checkbox"
                            aria-label={`Série ${si + 1} à l’échec`}
                            checked={!!s.toFailure || s.type === 'echec'}
                            onChange={(e) =>
                              setEdit((y) => ({ ...y, toFailure: e.target.checked || undefined, type: y.type === 'echec' ? 'normale' : y.type }))
                            }
                            className="h-[18px] w-[18px] accent-[rgb(var(--muscu))]"
                          />
                        </td>
                        <td className="py-1">
                          <IconButton
                            label={`Retirer la série ${si + 1}`}
                            disabled={it.sets.length === 1}
                            onClick={() => editItem(it.id, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== s.id) }))}
                          >
                            <X size={14} />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <button
                type="button"
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muscu-ink hover:bg-glass/40"
                onClick={() =>
                  editItem(it.id, (x) => {
                    const last = x.sets[x.sets.length - 1];
                    return {
                      ...x,
                      sets: [
                        ...x.sets,
                        last
                          ? { ...last, id: uid(), dropStart: undefined }
                          : { id: uid(), type: 'normale', targetWeightKg: null, targetReps: 10, targetRpe: null },
                      ],
                    };
                  })
                }
              >
                <Plus size={14} aria-hidden /> Ajouter une série
              </button>
            </li>
          );
        })}
      </ol>

      <label className="mt-5 flex items-center gap-3">
        <span className="shrink-0 text-[14px] font-semibold text-ink">Ajouter un mouvement</span>
        <select
          value=""
          onChange={(e) => {
            if (e.target.value) addExercise(e.target.value);
          }}
          className="field !h-11 flex-1"
        >
          <option value="">Choisir…</option>
          <ExerciseOptions grouped={grouped} />
        </select>
      </label>
    </section>
  );
}

function ExerciseOptions({ grouped }: { grouped: Array<{ label: string; items: Exercise[] }> }) {
  return (
    <>
      {grouped.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.items.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

function NumCell({
  label,
  value,
  step,
  max,
  onChange,
}: {
  label: string;
  value: number | null;
  step: number;
  max?: number;
  onChange: (v: number | null) => void;
}) {
  return (
    <td className="py-1 pr-2">
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        min={0}
        max={max}
        step={step}
        value={value ?? ''}
        placeholder="—"
        onChange={(e) => {
          const v = num(e.target.value);
          onChange(v !== null && max !== undefined ? Math.min(max, v) : v);
        }}
        className="field num !h-9 !w-24 !px-3 text-right"
      />
    </td>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-glass/50 hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/* ----------------------------------------------------------- versions --- */

function Versions({ demo, onRestore }: { demo: boolean; onRestore: (v: SavedVersion) => void }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [versions, setVersions] = useState<SavedVersion[]>([]);
  const [confirm, setConfirm] = useState<number | null>(null);

  const load = async () => {
    setState('loading');
    try {
      setVersions(await listVersions());
      setState('ready');
    } catch {
      setState('error');
    }
  };

  return (
    <section className="glass p-5" aria-label="Versions précédentes">
      <h2 className="flex items-center gap-2 px-1 font-display text-[18px] font-semibold tracking-[-0.02em]">
        <History size={17} aria-hidden /> Versions précédentes
      </h2>
      <p className="mt-1.5 px-1 text-[13px] leading-snug text-ink-2">
        La sauvegarde garde les 20 dernières versions. En recharger une ne l’enregistre pas encore.
      </p>
      {demo ? (
        <p className="mt-3 px-1 text-[13px] text-ink-3">Indisponible en mode démo.</p>
      ) : state === 'idle' || state === 'error' ? (
        <>
          {state === 'error' && <p className="mt-3 px-1 text-[13px] font-semibold text-sante-ink">Lecture impossible.</p>}
          <button type="button" className="pill mt-4 w-full justify-center" onClick={() => void load()}>
            Afficher les versions
          </button>
        </>
      ) : state === 'loading' ? (
        <p className="mt-3 flex items-center gap-2 px-1 text-[13px] text-ink-2">
          <LoaderCircle size={14} className="animate-spin" aria-hidden /> Chargement…
        </p>
      ) : versions.length === 0 ? (
        <p className="mt-3 px-1 text-[13px] text-ink-2">Aucune version précédente.</p>
      ) : (
        <ul className="mt-3 max-h-[360px] overflow-y-auto">
          {versions.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-2 rounded-[12px] px-2 py-2 hover:bg-glass/30">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-ink first-letter:uppercase">
                  {fmtDay(new Date(v.savedAt))}{' '}
                  {new Date(v.savedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="block text-[12px] text-ink-3">
                  {v.deviceId === 'tableau-de-bord' ? 'Tableau de bord' : 'Téléphone'} · {v.routines.length} séance
                  {v.routines.length > 1 ? 's' : ''}
                </span>
              </span>
              {confirm === v.id ? (
                <button type="button" className="pill pill-primary !h-8 !px-3 text-[12px]" onClick={() => onRestore(v)}>
                  Recharger
                </button>
              ) : (
                <button type="button" className="pill !h-8 !px-3 text-[12px]" onClick={() => setConfirm(v.id)}>
                  Choisir
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ outils --- */

function sortRoutines(rs: Routine[]): Routine[] {
  return [...rs].sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || b.updatedAt - a.updatedAt);
}

function folderGroups(rs: Routine[], folders: RoutineFolder[]) {
  const ordered = [...folders].sort((a, b) => a.order - b.order);
  const groups = ordered.map((f) => ({ id: f.id as string | null, name: f.name, routines: rs.filter((r) => r.folderId === f.id) }));
  const known = new Set(ordered.map((f) => f.id));
  const loose = rs.filter((r) => !r.folderId || !known.has(r.folderId));
  if (loose.length) groups.push({ id: null, name: groups.length ? 'Sans dossier' : '', routines: loose });
  return groups.filter((g) => g.routines.length > 0);
}

function groupExercises(exercises: Exercise[]) {
  return MUSCLE_GROUP_ORDER.map((g) => ({
    label: MUSCLE_GROUP_LABELS[g],
    items: exercises.filter((e) => e.muscleGroup === g).sort((a, b) => a.name.localeCompare(b.name, 'fr')),
  })).filter((g) => g.items.length > 0);
}
