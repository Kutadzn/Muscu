import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { sectionTitle } from './styles'

/**
 * Listes groupées façon iOS (Réglages, Forme) : une surface arrondie, des lignes séparées
 * par un filet de 0,5 px décalé après l'icône. C'est le conteneur par défaut de l'app,
 * plutôt qu'une pile de cartes séparées.
 */

interface SectionProps {
  title?: ReactNode
  /** Élément à droite du titre (compteur, bouton…). */
  aside?: ReactNode
  /** Note sous la liste. */
  footer?: ReactNode
  children: ReactNode
  className?: string
}

export function Section({ title, aside, footer, children, className = '' }: SectionProps) {
  return (
    <section className={className}>
      {(title || aside) && (
        <div className="flex items-baseline justify-between gap-3">
          {title && <h2 className={sectionTitle}>{title}</h2>}
          {aside && <div className="mb-2 px-1 text-subhead text-label-2">{aside}</div>}
        </div>
      )}
      {children}
      {footer && <p className="mt-2 px-4 text-footnote text-label-2">{footer}</p>}
    </section>
  )
}

/** La surface de la liste. `inset` : décalage du filet (px), aligné sur le texte des lignes. */
export function List({ children, inset = 16, className = '' }: { children: ReactNode; inset?: number; className?: string }) {
  return (
    <ul className={`surface grouped overflow-hidden rounded-[22px] ${className}`} style={{ ['--row-inset' as string]: `${inset}px` }}>
      {children}
    </ul>
  )
}

interface ListRowProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Icône, tuile ou pastille à gauche. */
  leading?: ReactNode
  /** Valeur ou contrôle à droite. */
  trailing?: ReactNode
  to?: string
  onClick?: () => void
  /** Chevron « › » (affiché par défaut pour les liens). */
  chevron?: boolean
  className?: string
}

export function ListRow({ title, subtitle, leading, trailing, to, onClick, chevron = to !== undefined, className = '' }: ListRowProps) {
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body">{title}</span>
        {subtitle && <span className="mt-0.5 block truncate text-subhead text-label-2">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0 text-body text-label-2">{trailing}</span>}
      {chevron && <ChevronRight size={18} strokeWidth={2.4} className="-mr-1 shrink-0 text-label-3" aria-hidden />}
    </>
  )
  const base = `flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left ${className}`
  return (
    <li>
      {to !== undefined ? (
        <Link to={to} className={`press ${base}`}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={`press ${base}`}>
          {body}
        </button>
      ) : (
        <div className={base}>{body}</div>
      )}
    </li>
  )
}
