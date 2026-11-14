/**
 * Petit identifiant unique pour les `key` React des listes.
 * On évite `crypto.randomUUID()` : il n'existe que dans un « contexte sécurisé » (https
 * ou localhost) et planterait si on ouvre l'app depuis le téléphone via http://192.168.x.x.
 */
export function newUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
