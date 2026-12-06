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
  sectionOfKey,
  sectionOfStore,
  writeSection,
  type SectionId,
  type SectionPayload,
} from './sections';

/* ------------------------------------------------------------------ API -- */

export interface RemoteHead {
  updatedAt: string;
  schema: number;
}

export interface RemoteApi {
  head(id: SectionId): Promise<RemoteHead | null>;
  get(id: SectionId): Promise<(RemoteHead & { payload: SectionPayload }) | null>;
  put(id: SectionId, payload: SectionPayload, schema: number, deviceId: string): Promise<string>;
}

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
  writingMeta = true;
  try {
    localStorage.setItem(metaKey(id), JSON.stringify(next));
  } finally {
    writingMeta = false;
  }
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
let writingMeta = false;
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
      void push(id).catch(fail);
    }, PUSH_DELAY_MS),
  );
}

async function push(id: SectionId): Promise<void> {
  if (!api) return;
  // Le drapeau tombe AVANT la lecture : une ecriture pendant l'envoi le
  // relevera, et partira au tour suivant au lieu d'etre perdue.
  setMeta(id, { dirty: false });
  try {
    const payload = await readSection(id);
    const updatedAt = await api.put(id, payload, SECTIONS[id].schema, deviceId());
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

export type SectionResult = 'ok' | 'restored' | 'conflict' | 'update';

/** Met une section d'accord avec le compte. */
export async function syncSection(id: SectionId): Promise<SectionResult> {
  if (!api) return 'ok';
  const def = SECTIONS[id];
  const meta = getMeta(id);
  const head = await api.head(id);

  if (!head) {
    // Rien en ligne : cet appareil devient la reference.
    setMeta(id, { linked: true });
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
      setMeta(id, { linked: true });
      await push(id);
      return 'ok';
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
    for (const id of SECTION_IDS) {
      const result = await syncSection(id);
      if (result === 'restored') restored = true;
      if (result === 'conflict') conflicts.push(id);
      if (result === 'update') update = true;
    }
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
    void push(id).catch(fail);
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

  if (typeof Storage === 'undefined') return;
  const storage = Storage.prototype;
  const setItem = storage.setItem;
  const removeItem = storage.removeItem;
  storage.setItem = function (this: Storage, key: string, value: string) {
    setItem.call(this, key, value);
    const id = !writingMeta && sectionOfKey(key);
    if (id) markDirty(id);
  };
  storage.removeItem = function (this: Storage, key: string) {
    removeItem.call(this, key);
    const id = !writingMeta && sectionOfKey(key);
    if (id) markDirty(id);
  };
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
