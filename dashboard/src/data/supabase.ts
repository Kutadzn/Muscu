/**
 * Connexion au meme projet Supabase que l'app.
 *
 * L'URL et la cle « anon » sont publiques par nature ; ce qui protege les
 * donnees, ce sont les regles d'acces de la base (chaque ligne n'est lisible
 * que par son proprietaire) et la fermeture des inscriptions. Le tableau de
 * bord garde sa propre session : se deconnecter ici ne deconnecte pas l'app.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(URL && KEY);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!supabaseConfigured) throw new Error('Supabase n’est pas configuré.');
  client ??= createClient(URL!, KEY!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'muscu-dashboard:auth',
    },
  });
  return client;
}

export function authErrorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Cet e-mail n’a pas encore été confirmé.';
  if (/fetch|network/i.test(msg)) return 'Pas de connexion internet. Réessaie dès que le réseau revient.';
  if (/rate limit|too many/i.test(msg)) return 'Trop d’essais. Patiente une minute avant de réessayer.';
  return 'Connexion impossible pour le moment. Réessaie.';
}
