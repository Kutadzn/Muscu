import { CalendarDays, ChevronRight, Dumbbell, HardDriveDownload, Scale, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/ui/PageHeader'
import { useBackupReminder } from '../backup/useBackupReminder'

interface Entry {
  to: string
  label: string
  hint: string
  icon: LucideIcon
  color: string
}

const ENTRIES: readonly Entry[] = [
  { to: '/plus/calendrier', label: 'Calendrier', hint: 'Régularité et série de semaines', icon: CalendarDays, color: '#2563eb' },
  { to: '/plus/poids', label: 'Poids de corps', hint: 'Poids et mensurations', icon: Scale, color: '#059669' },
  { to: '/plus/exercices', label: 'Exercices', hint: 'Bibliothèque et exercices perso', icon: Dumbbell, color: '#e11d48' },
  { to: '/plus/sauvegarde', label: 'Sauvegarde & réglages', hint: 'Export / import JSON, minuteur', icon: HardDriveDownload, color: '#7c3aed' },
]

/** Onglet « Plus » : accès aux écrans secondaires. */
export function MorePage() {
  const { due } = useBackupReminder()
  return (
    <>
      <PageHeader title="Plus" />
      <ul className="flex flex-col gap-3 px-4 pb-6">
        {ENTRIES.map(({ to, label, hint, icon: Icon, color }) => (
          <li key={to}>
            <Link to={to} className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm transition active:scale-[0.98] dark:bg-zinc-900">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white" style={{ backgroundColor: color }}>
                <Icon size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-black">{label}</span>
                <span className="block text-sm text-zinc-500">{hint}</span>
              </span>
              {to === '/plus/sauvegarde' && due && <span className="size-2.5 rounded-full bg-rose-500" aria-label="Sauvegarde conseillée" />}
              <ChevronRight className="text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-6 text-center text-xs text-zinc-400">
        Tes données restent sur ce téléphone, dans le navigateur. Aucune donnée n’est envoyée sur Internet.
      </p>
    </>
  )
}
