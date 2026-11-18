/**
 * Squelettes de chargement. Ils n'apparaissent qu'après 150 ms (classe `skeleton`) :
 * les données locales arrivent presque toujours avant, et on évite ainsi un clignotement.
 */
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="surface overflow-hidden rounded-[22px]" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <span className="skeleton size-9 shrink-0 rounded-[10px]" />
          <span className="flex-1">
            <span className="skeleton block h-4 w-2/5 rounded-md" />
            <span className="skeleton mt-2 block h-3 w-3/5 rounded-md" />
          </span>
        </div>
      ))}
    </div>
  )
}
