/** Classes réutilisées, tirées des tokens de DESIGN.md (aucune valeur inventée ici). */

/** Surface de contenu : rayon 22 px, marge intérieure 16 px. */
export const card = 'surface rounded-[22px] p-4'

/** Champ de saisie iOS : remplissage gris, 16 px minimum (pas de zoom sur iPhone). */
export const input =
  'h-11 w-full rounded-xl fill px-3.5 text-body placeholder:text-label-3 outline-none transition-shadow focus-visible:outline-none focus:ring-2 focus:ring-accent/50'

/** Libellé de champ. */
export const label = 'mb-1.5 block px-1 text-footnote text-label-2'

/** Titre de section au-dessus d'une liste groupée (pas de majuscules criardes : un vrai titre). */
export const sectionTitle = 'mb-2 px-1 text-title-3'

/** Ajoute une transparence à une couleur hexadécimale : withAlpha('#f43f5e', 0.15). */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}
