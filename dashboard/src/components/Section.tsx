import type { ReactNode } from 'react';
import { cx } from '~/lib';

/** Un panneau de verre : un titre, une aide facultative, le contenu. */
export function Panel({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('glass p-7', className)}>
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        {aside && <div className="text-[13px] text-ink-3">{aside}</div>}
      </header>
      {children}
    </section>
  );
}
