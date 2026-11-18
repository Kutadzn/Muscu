import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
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
 * En-tête façon iOS : un grand titre dans la page, qui se replie en petit titre centré
 * dans la barre du haut quand on fait défiler (comme Réglages ou Forme).
 *
 * - La barre est transparente tant que le grand titre est visible ; dès qu'il passe dessous,
 *   un flou progressif (« scroll edge effect ») apparaît pour garder le petit titre lisible.
 * - Les boutons (retour, actions) sont des pastilles de Liquid Glass flottantes.
 */
export function PageHeader({ title, subtitle, back = false, backTo, actions }: PageHeaderProps) {
  const navigate = useNavigate()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [collapsed, setCollapsed] = useState(false)

  // Le grand titre sort-il de l'écran (sous la barre) ? IntersectionObserver : aucun calcul au défilement.
  useEffect(() => {
    const el = titleRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setCollapsed(entry ? !entry.isIntersecting : false), {
      rootMargin: '-56px 0px 0px 0px',
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <header className="pt-safe sticky top-0 z-20">
        {/* Flou progressif sur toute la largeur, visible seulement quand le contenu passe dessous */}
        <div
          className={`pointer-events-none absolute top-0 -bottom-5 left-1/2 w-screen -translate-x-1/2 backdrop-blur-xl transition-opacity duration-200 ${
            collapsed ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background: 'color-mix(in srgb, var(--bg) 72%, transparent)',
            maskImage: 'linear-gradient(to bottom, black 60%, transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent)',
          }}
          aria-hidden
        />
        <div className="relative flex h-14 items-center gap-2 px-3">
          {back ? (
            <LiquidGlass radius="pill" bezel={12} strength={18} className="size-11 shrink-0">
              <button
                type="button"
                aria-label="Retour"
                onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
                className="grid size-full place-items-center rounded-full"
              >
                <ChevronLeft size={26} strokeWidth={2.2} className="-ml-0.5" />
              </button>
            </LiquidGlass>
          ) : (
            <span className="size-11 shrink-0" />
          )}
          {/* Petit titre centré, qui apparaît quand le grand titre est sorti de l'écran */}
          <p
            className={`min-w-0 flex-1 truncate text-center text-headline transition-[opacity,transform] duration-200 ease-out ${
              collapsed ? 'opacity-100' : 'translate-y-1 opacity-0'
            }`}
            aria-hidden={!collapsed}
          >
            {title}
          </p>
          <div className="flex min-w-11 shrink-0 items-center justify-end gap-2">{actions}</div>
        </div>
      </header>
      <div className="px-4 pt-1 pb-5">
        <h1 ref={titleRef} className="text-large-title text-balance first-letter:uppercase">
          {title}
        </h1>
        {subtitle && <div className="mt-1 text-subhead text-label-2 first-letter:uppercase">{subtitle}</div>}
      </div>
    </>
  )
}
