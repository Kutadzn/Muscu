import { HardDriveDownload } from 'lucide-react'
import { Link } from 'react-router'
import { useBackupReminder } from './useBackupReminder'

/** Bandeau discret qui invite à exporter ses données quand la dernière sauvegarde date. */
export function BackupReminder() {
  const { due, daysSinceExport } = useBackupReminder()
  if (!due) return null
  return (
    <Link
      to="/plus/sauvegarde"
      className="surface press flex items-center gap-3 rounded-[22px] px-4 py-3 text-subhead"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-gold text-white" aria-hidden>
        <HardDriveDownload size={18} />
      </span>
      <span className="flex-1">
        {daysSinceExport === null
          ? 'Pense à sauvegarder tes données (elles ne sont stockées que sur ce téléphone).'
          : `Dernière sauvegarde il y a ${daysSinceExport} jours. Un petit export ?`}
      </span>
      <span className="font-semibold text-accent">Exporter</span>
    </Link>
  )
}
