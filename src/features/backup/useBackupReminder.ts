import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../data/db'
import { useSetting } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'

/** Délai après lequel on rappelle d'exporter. */
export const BACKUP_REMINDER_DAYS = 7

/**
 * Faut-il rappeler d'exporter ?
 * Oui s'il y a au moins une séance terminée ET que le dernier export date de plus de 7 jours
 * (ou n'a jamais eu lieu). Inutile d'embêter quelqu'un qui n'a encore rien saisi.
 */
export function useBackupReminder(): { due: boolean; daysSinceExport: number | null } {
  const now = useNow(60_000)
  const lastExportAt = useSetting('lastExportAt')
  const sessionCount = useLiveQuery(() => db.sessions.where('status').equals('done').count())

  if (lastExportAt === undefined || sessionCount === undefined || sessionCount === 0) {
    return { due: false, daysSinceExport: null }
  }
  if (lastExportAt === 0) return { due: true, daysSinceExport: null }
  const days = Math.floor((now - lastExportAt) / 86_400_000)
  return { due: days >= BACKUP_REMINDER_DAYS, daysSinceExport: days }
}
