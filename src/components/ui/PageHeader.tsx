import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { LiquidGlass } from '../liquid/LiquidGlass'

interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Affiche une flèche retour (vers la page précédente, ou `backTo` si fourni). */
  back?: boolean
  backTo?: string
  actions?: ReactNode
}

/**
 * En-tête collant façon iOS 26 : pas de barre opaque, le contenu passe dessous.
 * Un calque flouté dont l'opacité décroît vers le bas (« scroll edge effect » d'Apple)
 * garde le titre lisible ; les boutons sont des pastilles de Liquid Glass.
 */
export function PageHeader({ title, subtitle, back = false, backTo, actions }: PageHeaderProps) {
  const navigate = useNavigate()
  return (
    <header className="pt-safe sticky top-0 z-20">
      {/* Flou progressif sur toute la largeur de l'écran : le masque le fait s'estomper vers le bas */}
      <div
        className="pointer-events-none absolute top-0 -bottom-6 left-1/2 w-screen -translate-x-1/2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--page-bg) 70%, transparent)',
          maskImage: 'linear-gradient(to bottom, black 55%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent)',
        }}
        aria-hidden
      />
      <div className="relative flex min-h-16 items-center gap-3 px-4 py-3">
        {back && (
          <LiquidGlass radius="pill" bezel={12} strength={20} className="size-11 shrink-0">
            <button
              type="button"
              aria-label="Retour"
              onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
              className="grid size-full place-items-center rounded-full active:bg-white/30 dark:active:bg-white/10"
            >
              <ChevronLeft size={26} />
            </button>
          </LiquidGlass>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[1.7rem] leading-tight font-bold tracking-tight">{title}</h1>
          {subtitle && <div className="truncate text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
