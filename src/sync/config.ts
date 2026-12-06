/**
 * Reglages de la synchro, sans le client Supabase : ce fichier part dans le
 * premier chargement, le client (lourd) arrive a part, a la demande.
 */

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Sans ces deux variables, l'app reste 100 % locale, comme avant. */
export const syncConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Messages d'erreur de connexion, en clair. */
export function authErrorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Cet e-mail n’a pas encore été confirmé.';
  if (/fetch|network/i.test(msg)) return 'Pas de connexion internet. Réessaie dès que le réseau revient.';
  if (/rate limit|too many/i.test(msg)) return 'Trop d’essais. Patiente une minute avant de réessayer.';
  return 'Connexion impossible pour le moment. Réessaie.';
}
