import { CalendarDays, Dumbbell, HardDriveDownload, Scale, type LucideIcon } from 'lucide-react'
import { List, ListRow, Section } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { useBackupReminder } from '../backup/useBackupReminder'

interface Entry {
  to: string
  label: string
  hint: string
  icon: LucideIcon
  /** Couleur de la tuile d'icône (couleurs système d'Apple, comme dans Réglages). */
  color: string
}

const SUIVI: readonly Entry[] = [
  { to: '/plus/calendrier', label: 'Calendrier', hint: 'Régularité et série de semaines', icon: CalendarDays, color: '#ff3b30' },
  { to: '/plus/poids', label: 'Poids de corps', hint: 'Poids et mensurations', icon: Scale, color: '#34c759' },
]
const APP: readonly Entry[] = [
  { to: '/plus/exercices', label: 'Exercices', hint: 'Bibliothèque et exercices perso', icon: Dumbbell, color: '#ff9500' },
  { to: '/plus/sauvegarde', label: 'Sauvegarde et réglages', hint: 'Thème, export, fond d’écran, minuteur', icon: HardDriveDownload, color: '#8e8e93' },
]

/** Onglet « Plus » : écrans secondaires, en listes groupées façon Réglages. */
export function MorePage() {
  const { due } = useBackupReminder()

  const rows = (entries: readonly Entry[]) =>
    entries.map(({ to, label, hint, icon: Icon, color }) => (
      <ListRow
        key={to}
        to={to}
        leading={
          <span className="grid size-8 shrink-0 place-items-center rounded-[8px] text-white" style={{ backgroundColor: color }} aria-hidden>
            <Icon size={18} strokeWidth={2.2} />
          </span>
        }
        title={label}
        subtitle={hint}
        trailing={
          to === '/plus/sauvegarde' &&
          due && <span className="block size-2.5 rounded-full bg-danger" role="img" aria-label="Sauvegarde conseillée" />
        }
      />
    ))

  return (
    <>
      <PageHeader title="Plus" />
      <div className="flex flex-col gap-8 px-4">
        <Section title="Suivi">
          <List inset={60}>{rows(SUIVI)}</List>
        </Section>
        <Section
          title="Application"
          footer="Tes données restent sur ce téléphone, dans le navigateur. Rien n’est envoyé sur Internet."
        >
          <List inset={60}>{rows(APP)}</List>
        </Section>
      </div>
    </>
  )
}
