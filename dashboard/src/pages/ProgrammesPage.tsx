import { ArrowDown, ArrowUp, Check, Copy, FolderPlus, GripVertical, History, Link2, LoaderCircle, Pencil, Plus, RotateCcw, Save, Trash2, Unlink2, X } from 'lucide-react';
import { supersetLetters, supersetRuns } from '@/lib/superset';
import { MUSCLE_COLORS } from '@/ui/muscle';
import { useEffect, useMemo, useState } from 'react';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_ORDER } from '@/data/seedExercises';
import type { Exercise, Routine, RoutineFolder, RoutineItem, RoutineSet, SetType } from '@/types/domain';
import { PageHeader } from '~/components/PageHeader';
import { Select, type SelectGroup } from '~/components/Select';
import { Panel } from '~/components/Section';
import { useData, useDash } from '~/data/DataProvider';
import { ConflictError, listVersions, SchemaError, type SavedVersion } from '~/data/remote';
import { cx, fmtAgo, fmtDay } from '~/lib';
import { useHashParam } from '~/route';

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
  const [foldersTouched, setFoldersTouched] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const dirty = touched.size > 0 || foldersTouched;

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

  // Ouvert depuis la recherche : #/programmes/<id de la seance>.
  const param = useHashParam();
  useEffect(() => {
    if (param) setSelected(param);
  }, [param]);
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

  const duplicateRoutine = (src: Routine) => {
    const now = Date.now();
    // Nouveaux identifiants partout, et les supersets gardent leurs paires.
    const groups = new Map<string, string>();
    const r: Routine = {
      ...clone(src),
      id: uid(),
      name: `${src.name || 'Séance'} (copie)`,
      createdAt: now,
      updatedAt: now,
      lastPerformedAt: null,
      order: undefined,
      items: src.items.map((it) => ({
        ...clone(it),
        id: uid(),
        supersetGroup: it.supersetGroup
          ? (groups.get(it.supersetGroup) ?? groups.set(it.supersetGroup, uid()).get(it.supersetGroup)!)
          : null,
        sets: it.sets.map((x) => ({ ...x, id: uid() })),
      })),
    };
    setRoutines((rs) => [...rs, r]);
    setTouched((t) => new Set(t).add(r.id));
    setSelected(r.id);
    setMessage(null);
  };

  const editFolders = (fn: (fs: RoutineFolder[]) => RoutineFolder[]) => {
    setFolders((fs) => fn(fs).map((f, i) => ({ ...f, order: i })));
    setFoldersTouched(true);
    setMessage(null);
  };

  const addFolder = () => {
    const f: RoutineFolder = { id: uid(), name: 'Nouveau dossier', order: folders.length, createdAt: Date.now() };
    editFolders((fs) => [...[...fs].sort((a, b) => a.order - b.order), f]);
    return f.id;
  };

  const removeFolder = (id: string) => {
    // Les seances du dossier ne disparaissent pas : elles passent « Sans dossier ».
    routines.filter((r) => r.folderId === id).forEach((r) => edit(r.id, (x) => ({ ...x, folderId: null })));
    editFolders((fs) => [...fs].sort((a, b) => a.order - b.order).filter((f) => f.id !== id));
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
    setFoldersTouched(false);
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
      setFoldersTouched(false);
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
    setFoldersTouched(true);
    setSelected(null);
    setMessage({ tone: 'ok', text: 'Version chargée dans l’éditeur. Vérifie-la, puis enregistre pour la remettre en service.' });
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-6 pb-16 pt-12 xl:px-10">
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
            {message?.text ??
              (touched.size
                ? `${touched.size} séance${touched.size > 1 ? 's' : ''} modifiée${touched.size > 1 ? 's' : ''}, pas encore enregistrée${touched.size > 1 ? 's' : ''}.`
                : 'Dossiers modifiés, pas encore enregistrés.')}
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

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="grid grid-cols-2 items-start gap-6 xl:sticky xl:top-5 xl:flex xl:flex-col xl:max-h-[calc(100vh-40px)] xl:overflow-y-auto xl:overflow-x-hidden">
          <section className="glass p-5" aria-label="Séances">
            {folderGroups(sorted, folders).map((g) => (
              <div key={g.id ?? 'racine'} className="mb-4 last:mb-0">
                {g.id ? (
                  <FolderHeader
                    name={g.name}
                    count={g.routines.length}
                    autoEdit={g.id === newFolder}
                    onRename={(name) => editFolders((fs) => fs.map((f) => (f.id === g.id ? { ...f, name } : f)))}
                    onRemove={() => removeFolder(g.id!)}
                  />
                ) : (
                  g.name && <h2 className="mb-1 px-3 text-[13px] font-semibold text-ink-2">{g.name}</h2>
                )}
                {g.id && g.routines.length === 0 && <p className="px-3 py-1.5 text-[12px] text-ink-3">Vide : range une séance ici avec « Dossier ».</p>}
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
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={addRoutine} className="pill flex-1 justify-center">
                <Plus size={16} aria-hidden /> Séance
              </button>
              <button type="button" onClick={() => setNewFolder(addFolder())} className="pill flex-1 justify-center">
                <FolderPlus size={16} aria-hidden /> Dossier
              </button>
            </div>
          </section>

          <Versions demo={data.demo} onRestore={restore} />
        </div>

        {current ? (
          <RoutineEditor
            key={current.id}
            routine={current}
            exercises={exerciseById}
            grouped={grouped}
            folders={folders}
            onChange={(fn) => edit(current.id, fn)}
            onRemove={() => removeRoutine(current.id)}
            onDuplicate={() => duplicateRoutine(current)}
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
  folders,
  onChange,
  onRemove,
  onDuplicate,
}: {
  routine: Routine;
  exercises: Map<string, Exercise>;
  grouped: SelectGroup[];
  folders: RoutineFolder[];
  onChange: (fn: (r: Routine) => Routine) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const items = [...r.items].sort((a, b) => a.order - b.order);
  const runs = supersetRuns(items);
  const letters = supersetLetters(runs);
  const letterOf = new Map<string, string>();
  runs.forEach((run, i) => run.forEach((it) => letters[i] && letterOf.set(it.id, letters[i]!)));
  const linked = (i: number) => {
    const a = items[i];
    const b = items[i + 1];
    return !!a?.supersetGroup && a.supersetGroup === b?.supersetGroup;
  };

  /** Lie (ou separe) le mouvement i et le suivant ; un groupe d'un seul redevient un mouvement seul. */
  const toggleLink = (i: number) =>
    setItems((list) => {
      const next = list.map((x) => ({ ...x }));
      const a = next[i]!;
      const b = next[i + 1]!;
      if (a.supersetGroup && a.supersetGroup === b.supersetGroup) {
        const old = a.supersetGroup;
        const fresh = uid();
        for (let k = i + 1; k < next.length && next[k]!.supersetGroup === old; k++) next[k]!.supersetGroup = fresh;
      } else {
        const g = a.supersetGroup ?? b.supersetGroup ?? uid();
        const old = b.supersetGroup;
        a.supersetGroup = g;
        for (let k = i + 1; k < next.length && (k === i + 1 || (old && next[k]!.supersetGroup === old)); k++) next[k]!.supersetGroup = g;
      }
      return normalizeGroups(next);
    });

  const setItems = (fn: (items: RoutineItem[]) => RoutineItem[]) =>
    onChange((x) => ({ ...x, items: fn([...x.items].sort((a, b) => a.order - b.order)).map((it, i) => ({ ...it, order: i })) }));

  const editItem = (id: string, fn: (it: RoutineItem) => RoutineItem) =>
    setItems((list) => list.map((it) => (it.id === id ? fn(it) : it)));

  const move = (index: number, delta: number) =>
    setItems((list) => {
      const next = [...list];
      const [it] = next.splice(index, 1);
      next.splice(index + delta, 0, it!);
      return normalizeGroups(next);
    });

  const moveTo = (id: string, to: number) =>
    setItems((list) => {
      const from = list.findIndex((x) => x.id === id);
      if (from < 0 || from === to) return list;
      const next = [...list];
      const [it] = next.splice(from, 1);
      next.splice(from < to ? to - 1 : to, 0, it!);
      return normalizeGroups(next);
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
        <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
          <div className="flex gap-2">
            <button type="button" className="pill text-ink-2" onClick={onDuplicate}>
              <Copy size={15} aria-hidden /> Dupliquer
            </button>
        {confirmDelete ? (
          <div className="flex gap-2">
            <button type="button" className="pill" onClick={() => setConfirmDelete(false)}>
              Garder
            </button>
            <button type="button" className="pill !bg-sante/85 text-white" onClick={onRemove}>
              <Trash2 size={15} aria-hidden /> Supprimer la séance
            </button>
          </div>
        ) : (
          <button type="button" className="pill text-ink-2" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} aria-hidden /> Supprimer
          </button>
        )}
          </div>
          <Select
            label="Dossier"
            value={r.folderId && folders.some((f) => f.id === r.folderId) ? r.folderId : ''}
            onChange={(v) => onChange((x) => ({ ...x, folderId: v || null }))}
            groups={[
              {
                options: [
                  { value: '', label: 'Sans dossier' },
                  ...[...folders].sort((a, b) => a.order - b.order).map((f) => ({ value: f.id, label: f.name || 'Sans nom' })),
                ],
              },
            ]}
            className="w-[240px]"
          />
        </div>
      </div>

      <ol className="mt-6 flex flex-col" onDragLeave={(e) => e.currentTarget === e.target && setOver(null)}>
        {items.map((it, index) => {
          const ex = exercises.get(it.exerciseId);
          const letter = letterOf.get(it.id);
          const withNext = linked(index);
          const withPrev = index > 0 && linked(index - 1);
          return (
            <li
              key={it.id}
              draggable={armed === it.id}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', it.id);
                setDragging(it.id);
              }}
              onDragOver={(e) => {
                if (!dragging) return;
                e.preventDefault();
                const box = e.currentTarget.getBoundingClientRect();
                setOver(e.clientY < box.top + box.height / 2 ? index : index + 1);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && over !== null) moveTo(dragging, over);
                setDragging(null);
                setOver(null);
                setArmed(null);
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
                setArmed(null);
              }}
              className="relative"
            >
              {over === index && dragging && <DropLine top />}
              <div
                className={cx(
                  'relative rounded-[22px] bg-glass/30 p-5 shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.35)] transition-opacity',
                  dragging === it.id && 'opacity-40',
                  letter && 'shadow-[inset_0_0_0_1px_rgb(var(--rim)/0.35),inset_4px_0_0_rgb(var(--muscu))]',
                  withPrev && 'rounded-t-[10px]',
                  withNext && 'rounded-b-[10px]',
                )}
              >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`Déplacer le mouvement ${index + 1} (glisser)`}
                  title="Glisser pour déplacer"
                  onPointerDown={() => setArmed(it.id)}
                  onPointerUp={() => setArmed(null)}
                  className="-ml-2 grid h-9 w-6 shrink-0 cursor-grab place-items-center rounded-[8px] text-ink-3 hover:bg-glass/50 hover:text-ink active:cursor-grabbing"
                >
                  <GripVertical size={16} aria-hidden />
                </button>
                <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muscu/15 text-[13px] font-bold text-muscu-ink">
                  {letter ? `${letter}${runs.find((run) => run.some((x) => x.id === it.id))!.findIndex((x) => x.id === it.id) + 1}` : index + 1}
                </span>
                <Select
                  label={`Mouvement ${index + 1}`}
                  value={it.exerciseId}
                  onChange={(v) => editItem(it.id, (x) => ({ ...x, exerciseId: v }))}
                  groups={ex ? grouped : [{ options: [{ value: it.exerciseId, label: 'Mouvement supprimé' }] }, ...grouped]}
                  searchable
                  className="flex-1"
                  triggerClassName="font-semibold"
                />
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
                          <Select
                            label={`Type de la série ${si + 1}`}
                            value={s.type === 'echec' ? 'normale' : s.type}
                            onChange={(v) => setEdit((y) => ({ ...y, type: v as SetType }))}
                            groups={[{ options: SET_TYPES }]}
                            size="sm"
                            className="w-[150px]"
                          />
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
              </div>
              {index < items.length - 1 && (
                <div className={cx('relative flex justify-center', withNext ? 'py-1' : 'py-2')}>
                  {withNext && <span className="absolute inset-y-0 left-[3px] w-1 bg-muscu" aria-hidden />}
                  <button
                    type="button"
                    onClick={() => toggleLink(index)}
                    aria-pressed={withNext}
                    className={cx(
                      'inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors',
                      withNext ? 'bg-muscu/15 text-muscu-ink hover:bg-muscu/25' : 'text-ink-3 hover:bg-glass/50 hover:text-ink-2',
                    )}
                  >
                    {withNext ? <Unlink2 size={13} aria-hidden /> : <Link2 size={13} aria-hidden />}
                    {withNext ? `Superset ${letter} · séparer` : 'Enchaîner en superset'}
                  </button>
                </div>
              )}
              {over === items.length && index === items.length - 1 && dragging && <DropLine />}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex items-center gap-3">
        <span className="shrink-0 text-[14px] font-semibold text-ink">Ajouter un mouvement</span>
        <Select
          label="Ajouter un mouvement"
          value=""
          onChange={addExercise}
          groups={grouped}
          placeholder="Choisir un mouvement…"
          searchable
          size="lg"
          className="flex-1"
        />
      </div>
    </section>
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
  // Un dossier vide reste visible : on vient peut-etre de le creer.
  return groups;
}

function groupExercises(exercises: Exercise[]): SelectGroup[] {
  return MUSCLE_GROUP_ORDER.map((g) => ({
    label: MUSCLE_GROUP_LABELS[g],
    color: MUSCLE_COLORS[g],
    options: exercises
      .filter((e) => e.muscleGroup === g)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      .map((e) => ({ value: e.id, label: e.name })),
  })).filter((g) => g.options.length > 0);
}

/** Un groupe de superset reduit a un seul mouvement n'en est plus un. */
function normalizeGroups(list: RoutineItem[]): RoutineItem[] {
  return list.map((it, i) => {
    if (!it.supersetGroup) return it;
    const alone = list[i - 1]?.supersetGroup !== it.supersetGroup && list[i + 1]?.supersetGroup !== it.supersetGroup;
    return alone ? { ...it, supersetGroup: null } : it;
  });
}

function DropLine({ top }: { top?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        'pointer-events-none absolute inset-x-4 z-10 h-[3px] rounded-full bg-muscu shadow-[0_0_0_3px_rgb(var(--muscu)/0.2)]',
        top ? '-top-[2px]' : '-bottom-[2px]',
      )}
    />
  );
}

function FolderHeader({
  name,
  count,
  autoEdit,
  onRename,
  onRemove,
}: {
  name: string;
  count: number;
  autoEdit: boolean;
  onRename: (name: string) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(autoEdit);
  const [draft, setDraft] = useState(name);
  const [confirm, setConfirm] = useState(false);

  if (editing)
    return (
      <form
        className="mb-1 flex items-center gap-1 px-1"
        onSubmit={(e) => {
          e.preventDefault();
          onRename(draft.trim() || 'Sans nom');
          setEditing(false);
        }}
      >
        <input
          autoFocus
          aria-label="Nom du dossier"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="field !h-8 flex-1 !rounded-[10px] !px-2.5 text-[13px] font-semibold"
        />
        <button type="submit" aria-label="Valider le nom" className="grid h-8 w-8 place-items-center rounded-full text-muscu-ink hover:bg-glass/50">
          <Check size={15} />
        </button>
      </form>
    );

  return (
    <div className="group mb-1 flex items-center gap-1 pl-3">
      <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-2">{name || 'Sans nom'}</h2>
      {confirm ? (
        <span className="flex items-center gap-1">
          <button type="button" className="h-7 rounded-full px-2.5 text-[12px] font-semibold text-ink-2 hover:bg-glass/50" onClick={() => setConfirm(false)}>
            Garder
          </button>
          <button type="button" className="h-7 rounded-full bg-sante/85 px-2.5 text-[12px] font-semibold text-white" onClick={onRemove}>
            Supprimer
          </button>
        </span>
      ) : (
        <span className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <button
            type="button"
            aria-label={`Renommer le dossier ${name}`}
            title="Renommer"
            onClick={() => {
              setDraft(name);
              setEditing(true);
            }}
            className="grid h-7 w-7 place-items-center rounded-full text-ink-3 hover:bg-glass/50 hover:text-ink"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            aria-label={`Supprimer le dossier ${name}`}
            title={count ? 'Supprimer (les séances restent, sans dossier)' : 'Supprimer'}
            onClick={() => setConfirm(true)}
            className="grid h-7 w-7 place-items-center rounded-full text-ink-3 hover:bg-glass/50 hover:text-ink"
          >
            <Trash2 size={13} />
          </button>
        </span>
      )}
    </div>
  );
}
