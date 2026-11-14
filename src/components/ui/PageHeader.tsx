import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Affiche une flèche retour (vers la page précédente, ou `backTo` si fourni). */
  back?: boolean
  backTo?: string
  actions?: ReactNode
}

/** En-tête de page collant en haut de l'écran. */
export function PageHeader({ title, subtitle, back = false, backTo, actions }: PageHeaderProps) {
  const navigate = useNavigate()
  return (
    <header className="pt-safe sticky top-0 z-20 bg-zinc-100/90 backdrop-blur dark:bg-zinc-950/90">
      <div className="flex min-h-16 items-center gap-2 px-4 py-3">
        {back && (
          <button
            type="button"
            aria-label="Retour"
            onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
            className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800"
          >
            <ChevronLeft size={28} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-black tracking-tight">{title}</h1>
          {subtitle && <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </header>
  )
}
