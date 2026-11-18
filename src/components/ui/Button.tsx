import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success' | 'plain'
type Size = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
}

/*
 * Variantes (voir DESIGN.md) :
 * - primary / success / danger : capsule teintée (couleur pleine + arêtes de verre)
 * - secondary : remplissage gris, texte accent (bouton secondaire iOS)
 * - plain : texte accent seul (bouton « lien » iOS)
 * - ghost : texte neutre, discret
 */
const VARIANTS: Record<Variant, string> = {
  primary: 'tinted bg-accent text-white',
  success: 'tinted bg-success text-white',
  danger: 'tinted bg-danger text-white',
  secondary: 'fill text-accent active:bg-fill-2',
  plain: 'text-accent active:opacity-50',
  ghost: 'text-label-2 active:bg-fill',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-4 text-subhead font-semibold',
  md: 'h-11 px-5 text-headline',
  lg: 'h-13 px-6 text-headline',
  xl: 'h-14 px-6 text-headline',
}

/**
 * Bouton de base. Capsule, compression légère à l'appui (retour immédiat au doigt),
 * états désactivé et focus clavier cohérents dans toute l'app.
 */
export function Button({ variant = 'primary', size = 'md', block = false, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap transition-[transform,background-color,opacity] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-35 ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}
