/**
 * Synchronisation des sections avec le compte.
 *
 * Principe : chaque appareil garde ses donnees en local (l'app marche hors
 * ligne), et pousse une photo de la section apres chaque modification. A
 * l'ouverture et au retour dans l'app, il regarde si le compte a ete modifie
 * ailleurs depuis la derniere fois, et le cas echeant reprend cette version.
 *
 * Le seul cas delicat : des modifications des DEUX cotes (deux appareils
 * utilises hors ligne, ou un appareil qui rejoint un compte deja rempli alors
 * qu'il a lui-meme des donnees). On ne fusionne pas deux historiques sans
 * identifiant commun : on demande lequel garder. L'autre version n'est pas
 * perdue pour autant, le serveur garde les precedentes (voir supabase/schema.sql).
 */

import { create } from 'zustand';
import {
  SECTIONS,
  SECTION_IDS,
  payloadHasData,
  readSection,
  sectionOfStore,
  writeSection,
  type SectionId,
  type SectionPayload,
} from './sections';

/* ------------------------------------------------------------------ API -- */

export interface RemoteHead {
  updatedAt: string;
  schema: number;
  /** Appareil qui a ecrit cette version (le tableau de bord signe « tableau-de-bord »). */
  deviceId?: string | null;
}

export interface RemoteApi {
  head(id: SectionId): Promise<RemoteHead | null>;
  get(id: SectionId): Promise<(RemoteHead & { payload: SectionPayload }) | null>;
  /**
   * Ecrit la section. Avec `expected`, l'ecriture n'a lieu que si le compte
   * est encore a cette version : sinon `StaleError`, et rien n'est ecrase.
   */
  put(id: SectionId, payload: SectionPayload, schema: number, deviceId: string, expected?: string | null): Promise<string>;
}

/** Le compte a change ailleurs depuis la derniere synchro : l'envoi est refuse. */
export class StaleError extends Error {
  constructor() {
    super('Le compte a été modifié sur un autre appareil.');
    this.name = 'StaleError';
  }
}

/** Le tableau de bord sur ordinateur ne modifie que les programmes. */
export const DASHBOARD_DEVICE = 'tableau-de-bord';

let api: RemoteApi | null = null;

/* ----------------------------------------------------------------- etat -- */

interface Meta {
  /** `updated_at` du compte tel qu'on l'a vu (ou ecrit) en dernier. */
  seen: string | null;
  /** Modifie ici depuis le dernier envoi. */
  dirty: boolean;
  /** Cet appareil a deja ete raccorde au compte pour cette section. */
  linked: boolean;
}

const metaKey = (id: SectionId) => `muscu:sync:${id}`;

function getMeta(id: SectionId): Meta {
  try {
    const raw = localStorage.getItem(metaKey(id));
    if (raw) return { seen: null, dirty: false, linked: false, ...(JSON.parse(raw) as Partial<Meta>) };
  } catch {
    /* illisible : on repart de zero, ce qui redemande un raccordement */
  }
  return { seen: null, dirty: false, linked: false };
}

function setMeta(id: SectionId, patch: Partial<Meta>): void {
  const next = { ...getMeta(id), ...patch };
  localStorage.setItem(metaKey(id), JSON.stringify(next));
}

export function deviceId(): string {
  const KEY = 'muscu:sync:device';
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export type SyncState = 'off' | 'idle' | 'syncing' | 'offline' | 'conflict' | 'update' | 'error';

interface SyncStore {
  state: SyncState;
  lastSyncAt: number | null;
  /** Sections en desaccord, en attente d'un choix. */
  conflicts: SectionId[];
  message: string | null;
}

export const useSync = create<SyncStore>(() => ({
  state: 'off',
  lastSyncAt: null,
  conflicts: [],
  message: null,
}));

/* -------------------------------------------------------------- moteur -- */

/** Vrai pendant qu'on ecrit une version venue du compte : ce n'est pas une modification locale. */
let restoring = false;
const timers = new Map<SectionId, ReturnType<typeof setTimeout>>();
const PUSH_DELAY_MS = 2500;

function markDirty(id: SectionId): void {
  if (restoring) return;
  setMeta(id, { dirty: true });
  schedulePush(id);
}

function schedulePush(id: SectionId): void {
  if (!api || !getMeta(id).linked) return;
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      void push(id).catch(onPushError);
    }, PUSH_DELAY_MS),
  );
}

/**
 * Envoi refuse parce que le compte a bouge ailleurs : on refait une synchro
 * complete, qui fusionne (programmes venus du tableau de bord) ou demande un
 * choix. Si elle a ecrit des donnees, l'ecran en memoire est perime.
 */
function onPushError(e: unknown): void {
  if (e instanceof StaleError) {
    void syncAll().then((restored) => {
      if (restored && typeof window !== 'undefined') window.location.reload();
    });
    return;
  }
  fail(e);
}

async function push(id: SectionId): Promise<void> {
  if (!api) return;
  // Le drapeau tombe AVANT la lecture : une ecriture pendant l'envoi le
  // relevera, et partira au tour suivant au lieu d'etre perdue.
  const meta = getMeta(id);
  setMeta(id, { dirty: false });
  try {
    const payload = await readSection(id);
    // Jamais d'envoi a l'aveugle : seulement par-dessus la version vue en dernier.
    const expected = meta.linked ? meta.seen : null;
    const updatedAt = await api.put(id, payload, SECTIONS[id].schema, deviceId(), expected);
    setMeta(id, { seen: updatedAt, linked: true });
    useSync.setState({ state: 'idle', lastSyncAt: Date.now(), message: null });
  } catch (e) {
    setMeta(id, { dirty: true });
    throw e;
  }
}

async function restore(id: SectionId): Promise<void> {
  if (!api) return;
  const remote = await api.get(id);
  if (!remote) return;
  restoring = true;
  try {
    await writeSection(id, remote.payload);
  } finally {
    restoring = false;
  }
  setMeta(id, { seen: remote.updatedAt, dirty: false, linked: true });
}

interface Dated {
  id: string;
  createdAt?: number;
  updatedAt?: number;
}

/**
 * Fusion d'une liste par identifiant. Present des deux cotes : le plus
 * recemment modifie gagne (a egalite, le compte). Present seulement ici : on
 * le garde s'il a ete cree apres la derniere synchro, sinon c'est qu'il a ete
 * supprime ailleurs. Present seulement sur le compte : on le prend.
 */
export function mergeById<T extends Dated>(local: T[], remote: T[], since: number): T[] {
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const out: T[] = [];
  for (const l of local) {
    const r = remoteById.get(l.id);
    if (r) {
      out.push((l.updatedAt ?? 0) > (r.updatedAt ?? 0) ? l : r);
      remoteById.delete(l.id);
    } else if ((l.createdAt ?? 0) > since) out.push(l);
  }
  return out.concat([...remoteById.values()]);
}

async function mergeProgramFromDashboard(remote: RemoteHead & { payload: SectionPayload }, since: number): Promise<void> {
  const local = await readSection('muscu');
  const ls = local.stores ?? {};
  const rs = remote.payload.stores ?? {};
  const merged: SectionPayload = {
    stores: {
      ...ls,
      routines: mergeById((ls.routines ?? []) as Dated[], (rs.routines ?? []) as Dated[], since),
      routineFolders: mergeById((ls.routineFolders ?? []) as Dated[], (rs.routineFolders ?? []) as Dated[], since),
    },
  };
  restoring = true;
  try {
    await writeSection('muscu', merged);
  } finally {
    restoring = false;
  }
  // Base : la version du compte. Les seances faites ici partent par-dessus.
  setMeta('muscu', { seen: remote.updatedAt, linked: true, dirty: true });
  await push('muscu');
}

export type SectionResult = 'ok' | 'restored' | 'conflict' | 'update';

/** Met une section d'accord avec le compte. */
export async function syncSection(id: SectionId): Promise<SectionResult> {
  if (!api) return 'ok';
  const def = SECTIONS[id];
  const meta = getMeta(id);
  const head = await api.head(id);

  if (!head) {
    // Rien en ligne : cet appareil devient la reference.
    setMeta(id, { linked: true, seen: null });
    if (meta.dirty || payloadHasData(id, await readSection(id))) await push(id);
    return 'ok';
  }

  // Deux versions de l'app differentes : on ne melange pas deux schemas.
  if (head.schema !== def.schema) return 'update';

  if (meta.linked && head.updatedAt === meta.seen) {
    if (meta.dirty) await push(id);
    return 'ok';
  }

  // Le compte a change ailleurs (ou cet appareil le rejoint pour la premiere fois).
  const localHasData = payloadHasData(id, await readSection(id));
  const conflict = meta.linked ? meta.dirty : localHasData;
  if (conflict) {
    const remote = await api.get(id);
    // Compte vide : rien a perdre, cet appareil le remplit.
    if (remote && !payloadHasData(id, remote.payload)) {
      setMeta(id, { linked: true, seen: remote.updatedAt });
      await push(id);
      return 'ok';
    }
    // Le tableau de bord n'a touche qu'aux programmes : le reste du compte est
    // la version que cet appareil connait deja. On fusionne sans rien demander.
    if (remote && id === 'muscu' && meta.linked && meta.seen && remote.deviceId === DASHBOARD_DEVICE) {
      // Date illisible : on garde tout ce qui est ici plutot que de supprimer a tort.
      const since = Date.parse(meta.seen);
      await mergeProgramFromDashboard(remote, Number.isFinite(since) ? since : -Infinity);
      return 'restored';
    }
    return 'conflict';
  }

  await restore(id);
  return 'restored';
}

/** Choix de l'utilisateur sur une section en desaccord. */
export async function resolveConflict(id: SectionId, keep: 'appareil' | 'compte'): Promise<void> {
  if (keep === 'compte') await restore(id);
  else {
    setMeta(id, { linked: true });
    await push(id);
  }
  useSync.setState((s) => ({ conflicts: s.conflicts.filter((c) => c !== id) }));
}

function fail(e: unknown): void {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  useSync.setState({
    state: offline ? 'offline' : 'error',
    message: offline ? null : e instanceof Error ? e.message : String(e),
  });
}

/**
 * Passe toutes les sections en revue. Renvoie vrai si une version venue du
 * compte a ete ecrite : l'ecran en memoire est alors perime.
 */
export async function syncAll(): Promise<boolean> {
  if (!api) return false;
  useSync.setState({ state: 'syncing' });
  let restored = false;
  const conflicts: SectionId[] = [];
  let update = false;
  try {
    // Les sections sont independantes : un aller-retour reseau pour toutes,
    // au lieu d'un par section a la suite (l'ouverture de l'app l'attend).
    const results = await Promise.all(SECTION_IDS.map((id) => syncSection(id)));
    results.forEach((result, i) => {
      if (result === 'restored') restored = true;
      if (result === 'conflict') conflicts.push(SECTION_IDS[i]!);
      if (result === 'update') update = true;
    });
    useSync.setState({
      state: conflicts.length ? 'conflict' : update ? 'update' : 'idle',
      conflicts,
      lastSyncAt: Date.now(),
      message: null,
    });
  } catch (e) {
    fail(e);
  }
  return restored;
}

/** Envoie tout de suite ce qui attend, par exemple quand l'app passe en arriere-plan. */
export function flushPending(): void {
  for (const [id, timer] of timers) {
    clearTimeout(timer);
    timers.delete(id);
    void push(id).catch(onPushError);
  }
}

/* --------------------------------------------------------- branchement -- */

let hooksInstalled = false;

/**
 * Repere toute ecriture locale, quelle que soit la section qui la fait.
 *
 * On ecoute au plus bas niveau (les methodes d'ecriture d'IndexedDB et du
 * stockage local) plutot que dans chaque ecran : un ecran ajoute plus tard
 * serait sinon oublie de la synchro sans que personne ne s'en apercoive.
 */
export function installWriteHooks(): void {
  if (hooksInstalled || typeof IDBObjectStore === 'undefined') return;
  hooksInstalled = true;

  const proto = IDBObjectStore.prototype;
  for (const method of ['put', 'add', 'delete', 'clear'] as const) {
    const original = proto[method] as (...args: unknown[]) => IDBRequest;
    (proto as unknown as Record<string, unknown>)[method] = function (this: IDBObjectStore, ...args: unknown[]) {
      const id = sectionOfStore(this.transaction.db.name, this.name);
      if (id) markDirty(id);
      return original.apply(this, args);
    };
  }
}

/** Branche le moteur sur un compte connecte. `null` le debranche (deconnexion). */
export function connect(remote: RemoteApi | null): void {
  api = remote;
  useSync.setState({ state: remote ? 'idle' : 'off', conflicts: [], message: null });
}

/** Oublie le raccordement de cet appareil (deconnexion) : la prochaine connexion repartira proprement. */
export function forgetDevice(): void {
  for (const id of SECTION_IDS) localStorage.removeItem(metaKey(id));
}
