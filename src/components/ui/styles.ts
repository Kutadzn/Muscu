/** Classes Tailwind réutilisées (une « carte » blanche arrondie, un champ de saisie…). */
export const card = 'rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900'

export const input =
  'h-12 w-full rounded-2xl border-2 border-transparent bg-zinc-100 px-4 text-base outline-none transition focus:border-accent dark:bg-zinc-800'

export const label = 'mb-1.5 block text-sm font-semibold text-zinc-500 dark:text-zinc-400'

/** Ajoute une transparence à une couleur hexadécimale : withAlpha('#f43f5e', 0.15). */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${a}`
}
