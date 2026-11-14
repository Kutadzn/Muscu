import type { ReactNode } from 'react'

/** Message affiché quand une liste est vide. */
export function EmptyState({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 text-6xl">{emoji}</div>
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mt-1 text-zinc-500 dark:text-zinc-400">{children}</div>}
    </div>
  )
}
