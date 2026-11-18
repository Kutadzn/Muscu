import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Message affiché quand une liste est vide. */
export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center text-balance">
      <span className="surface mb-4 grid size-16 place-items-center rounded-2xl text-label-2">
        <Icon size={28} strokeWidth={1.6} />
      </span>
      <p className="text-title-3">{title}</p>
      {children && <div className="mt-1 text-label-2">{children}</div>}
    </div>
  )
}
