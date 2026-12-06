/**
 * Client Supabase et adaptateur du moteur de synchro.
 *
 * L'URL et la cle « anon » sont publiques par nature : elles identifient le
 * projet, pas l'utilisateur. Ce qui protege les donnees, ce sont les regles
 * d'acces de la base (chaque ligne n'est lisible que par son proprietaire,
 * voir supabase/schema.sql) et la fermeture des inscriptions.
 *
 * Sans ces deux variables, l'app reste 100 % locale, comme avant : pratique
 * pour le developpement et les tests.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { RemoteApi } from './engine';
import type { SectionPayload } from './sections';
import { SUPABASE_ANON_KEY as KEY, SUPABASE_URL as URL, syncConfigured } from './config';

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!syncConfigured) throw new Error('Supabase n’est pas configuré.');
  client ??= createClient(URL!, KEY!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // Connexion par mot de passe uniquement : pas de lien a intercepter
      // dans l'URL (et le hash sert deja au routage).
      detectSessionInUrl: false,
      storageKey: 'muscu:auth',
    },
  });
  return client;
}

const TABLE = 'snapshots';

export const supabaseRemote: RemoteApi = {
  async head(id) {
    const { data, error } = await supabase()
      .from(TABLE)
      .select('updated_at, schema_version')
      .eq('section', id)
      .maybeSingle();
    if (error) throw error;
    return data ? { updatedAt: data.updated_at as string, schema: data.schema_version as number } : null;
  },

  async get(id) {
    const { data, error } = await supabase()
      .from(TABLE)
      .select('updated_at, schema_version, payload')
      .eq('section', id)
      .maybeSingle();
    if (error) throw error;
    return data
      ? {
          updatedAt: data.updated_at as string,
          schema: data.schema_version as number,
          payload: data.payload as SectionPayload,
        }
      : null;
  },

  async put(id, payload, schema, deviceId) {
    const { data, error } = await supabase()
      .from(TABLE)
      .upsert(
        { section: id, payload, schema_version: schema, device_id: deviceId },
        { onConflict: 'user_id,section' },
      )
      .select('updated_at')
      .single();
    if (error) throw error;
    return data.updated_at as string;
  },
};
