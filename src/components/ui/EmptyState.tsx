import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Message affiché quand une liste est vide. */
export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="glass mb-4 grid size-16 place-items-center rounded-2xl text-zinc-500 dark:text-zinc-400">
        <Icon size={28} strokeWidth={1.6} />
      </span>
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mt-1 text-zinc-500 dark:text-zinc-400">{children}</div>}
    </div>
  )
}
