import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success'
type Size = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
}

const VARIANTS: Record<Variant, string> = {
  primary: 'border border-white/25 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/35 active:brightness-95',
  secondary: 'glass text-zinc-900 active:bg-white/70 dark:text-zinc-100 dark:active:bg-white/15',
  danger: 'bg-rose-500 text-white active:bg-rose-600',
  success: 'border border-white/25 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/35 active:brightness-95',
  ghost: 'text-zinc-600 active:bg-white/50 dark:text-zinc-300 dark:active:bg-white/10',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm rounded-xl',
  md: 'h-12 px-4 text-base rounded-2xl',
  lg: 'h-14 px-5 text-lg rounded-2xl',
  xl: 'h-16 px-6 text-xl rounded-3xl',
}

/** Bouton de base. Par défaut : grand (h-12), facile à viser avec le pouce. */
export function Button({ variant = 'primary', size = 'md', block = false, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-bold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}
