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
      className="flex items-center gap-3 rounded-2xl bg-amber-400/15 px-4 py-3 text-sm text-amber-700 dark:text-amber-300"
    >
      <HardDriveDownload size={20} className="shrink-0" />
      <span className="flex-1">
        {daysSinceExport === null
          ? 'Pense à sauvegarder tes données (elles ne sont stockées que sur ce téléphone).'
          : `Dernière sauvegarde il y a ${daysSinceExport} jours. Un petit export ?`}
      </span>
      <span className="font-bold">Exporter</span>
    </Link>
  )
}
