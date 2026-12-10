/**
 * Synchro avec le compte : un faux serveur en memoire, de vraies bases locales.
 *
 * Ce qui compte ici, c'est de ne JAMAIS ecraser des donnees sans l'avoir
 * voulu : un appareil neuf reprend le compte, un compte vide recoit
 * l'appareil, et deux versions modifiees chacune de leur cote attendent un
 * choix au lieu de se marcher dessus.
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { connect, DASHBOARD_DEVICE, installWriteHooks, mergeById, resolveConflict, StaleError, syncSection, type RemoteApi } from './engine';
import { readSection, writeSection, type SectionId, type SectionPayload } from './sections';
import { routineRepo } from '@/services/repositories';
import type { Routine } from '@/types/domain';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
}

type Row = { payload: SectionPayload; updatedAt: string; schema: number; deviceId?: string };

function fakeRemote() {
  const rows = new Map<SectionId, Row>();
  let clock = 0;
  const stamp = () => `t${++clock}`;
  const api: RemoteApi = {
    async head(id) {
      const r = rows.get(id);
      return r ? { updatedAt: r.updatedAt, schema: r.schema, deviceId: r.deviceId ?? null } : null;
    },
    async get(id) {
      const r = rows.get(id);
      return r ? { ...r, payload: structuredClone(r.payload) } : null;
    },
    async put(id, payload, schema, deviceId, expected) {
      if (expected && rows.get(id)?.updatedAt !== expected) throw new StaleError();
      const updatedAt = stamp();
      rows.set(id, { payload: structuredClone(payload), updatedAt, schema, deviceId });
      return updatedAt;
    },
  };
  /** Ecriture faite « par un autre appareil ». */
  const elsewhere = (id: SectionId, payload: SectionPayload, schema = 4, deviceId = 'autre-telephone') =>
    rows.set(id, { payload, updatedAt: stamp(), schema, deviceId });
  return { api, rows, elsewhere };
}

const routine = (id: string, name: string): Routine => ({
  id,
  name,
  folderId: null,
  items: [],
  createdAt: 1,
  updatedAt: 1,
  lastPerformedAt: null,
});

const routineNames = async () => (await routineRepo.all()).map((r) => r.name).sort();

beforeEach(async () => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
  // Base Muscu videe entre deux cas.
  const current = await readSection('muscu');
  await writeSection('muscu', {
    stores: Object.fromEntries(Object.keys(current.stores ?? {}).map((k) => [k, []])),
  });
  installWriteHooks();
});

describe('synchro d’une section', () => {
  it('remplit un compte vide avec les données de l’appareil', async () => {
    const { api, rows } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));

    expect(await syncSection('muscu')).toBe('ok');
    const sent = rows.get('muscu')!.payload.stores!.routines as Routine[];
    expect(sent.map((r) => r.name)).toEqual(['Push']);
  });

  it('un appareil neuf reprend le compte sans rien demander', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    elsewhere('muscu', { stores: { routines: [routine('r1', 'Pull')] } });

    expect(await syncSection('muscu')).toBe('restored');
    expect(await routineNames()).toEqual(['Pull']);
  });

  it('demande un choix quand l’appareil et le compte ont chacun des données', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('local', 'Locale'));
    elsewhere('muscu', { stores: { routines: [routine('distante', 'Distante')] } });

    expect(await syncSection('muscu')).toBe('conflict');
    // Rien n'a ete ecrase en attendant.
    expect(await routineNames()).toEqual(['Locale']);

    await resolveConflict('muscu', 'compte');
    expect(await routineNames()).toEqual(['Distante']);
  });

  it('garder la version de l’appareil l’envoie sur le compte', async () => {
    const { api, rows, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('local', 'Locale'));
    elsewhere('muscu', { stores: { routines: [routine('distante', 'Distante')] } });
    await syncSection('muscu');

    await resolveConflict('muscu', 'appareil');
    const sent = rows.get('muscu')!.payload.stores!.routines as Routine[];
    expect(sent.map((r) => r.name)).toEqual(['Locale']);
  });

  it('reprend une modification faite ailleurs quand rien n’a bougé ici', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');

    elsewhere('muscu', { stores: { routines: [routine('r1', 'Push'), routine('r2', 'Jambes')] } });
    expect(await syncSection('muscu')).toBe('restored');
    expect(await routineNames()).toEqual(['Jambes', 'Push']);
  });

  it('envoie une modification locale repérée par les écritures', async () => {
    const { api, rows } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');

    await routineRepo.save(routine('r2', 'Dos'));
    expect(await syncSection('muscu')).toBe('ok');
    const sent = rows.get('muscu')!.payload.stores!.routines as Routine[];
    expect(sent.map((r) => r.name).sort()).toEqual(['Dos', 'Push']);
  });

  it('demande un choix si les deux côtés ont bougé depuis la dernière synchro', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');

    await routineRepo.save(routine('r2', 'Local'));
    elsewhere('muscu', { stores: { routines: [routine('r3', 'Ailleurs')] } });
    expect(await syncSection('muscu')).toBe('conflict');
  });

  it('refuse de mélanger deux versions de schéma', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    elsewhere('muscu', { stores: { routines: [routine('r1', 'Futur')] } }, 99);
    expect(await syncSection('muscu')).toBe('update');
    expect(await routineNames()).toEqual([]);
  });

  it('refuse d’écraser le compte s’il a bougé depuis la dernière synchro', async () => {
    const { api, rows, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');
    const seen = rows.get('muscu')!.updatedAt;

    elsewhere('muscu', { stores: { routines: [routine('r9', 'Ailleurs')] } });
    await expect(api.put('muscu', { stores: {} }, 4, 'moi', seen)).rejects.toBeInstanceOf(StaleError);
    expect((rows.get('muscu')!.payload.stores!.routines as Routine[])[0]!.name).toBe('Ailleurs');
  });

  it('fusionne sans rien demander un programme modifié sur le tableau de bord', async () => {
    const { api, rows, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');

    // Ici : une nouvelle seance creee apres la synchro. La-bas : Push renommee.
    await routineRepo.save({ ...routine('r2', 'Nouvelle'), createdAt: Date.now() + 1000 });
    elsewhere(
      'muscu',
      { stores: { routines: [{ ...routine('r1', 'Push lourd'), updatedAt: Date.now() + 5000 }] } },
      4,
      DASHBOARD_DEVICE,
    );

    expect(await syncSection('muscu')).toBe('restored');
    expect(await routineNames()).toEqual(['Nouvelle', 'Push lourd']);
    const sent = rows.get('muscu')!.payload.stores!.routines as Routine[];
    expect(sent.map((r) => r.name).sort()).toEqual(['Nouvelle', 'Push lourd']);
  });

  it('ne fusionne pas une version venue d’un autre téléphone', async () => {
    const { api, elsewhere } = fakeRemote();
    connect(api);
    await routineRepo.save(routine('r1', 'Push'));
    await syncSection('muscu');
    await routineRepo.save(routine('r2', 'Local'));
    elsewhere('muscu', { stores: { routines: [routine('r3', 'Ailleurs')] } });
    expect(await syncSection('muscu')).toBe('conflict');
  });

  it('fusion par identifiant : récent gagne, suppressions d’ailleurs respectées', () => {
    const local = [
      { id: 'a', updatedAt: 10, createdAt: 1 },
      { id: 'b', updatedAt: 1, createdAt: 1 },
      { id: 'c', updatedAt: 1, createdAt: 50 },
    ];
    const remote = [{ id: 'a', updatedAt: 5, createdAt: 1 }, { id: 'd', updatedAt: 1, createdAt: 1 }];
    const out = mergeById(local, remote, 20);
    expect(out.map((x) => x.id)).toEqual(['a', 'c', 'd']);
    expect(out[0]!.updatedAt).toBe(10);
  });

  it('ne synchronise ni les records ni la séance en cours', async () => {
    const payload = await readSection('muscu');
    expect(Object.keys(payload.stores ?? {})).not.toContain('records');
    expect(Object.keys(payload.stores ?? {})).not.toContain('activeSession');
  });
});
