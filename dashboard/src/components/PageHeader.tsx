import type { ReactNode } from 'react';

/** En-tete de page : grand titre, phrase d'accroche, pastille a droite. */
export function PageHeader({ title, lead, aside }: { title: string; lead?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-10 flex items-start justify-between gap-8">
      <div>
        <h1 className="font-display text-[68px] font-bold leading-[0.95] tracking-[-0.04em] text-ink">{title}</h1>
        {lead && <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.5] text-ink-2">{lead}</p>}
      </div>
      {aside && <div className="pill mt-3 shrink-0 text-ink-2">{aside}</div>}
    </header>
  );
}
