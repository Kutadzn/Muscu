import { BACKUP_VERSION, parseBackup, type BackupData } from '../domain/backup'
import { toISODate } from '../domain/format'
import { db } from './db'
import { setSetting } from './settingsRepo'

/** Photographie complète de la base. */
export async function exportData(): Promise<BackupData> {
  return db.transaction('r', [db.exercises, db.programs, db.sessions, db.bodyEntries, db.settings], async () => ({
    app: 'muscu' as const,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    exercises: await db.exercises.toArray(),
    programs: await db.programs.toArray(),
    sessions: await db.sessions.toArray(),
    bodyEntries: await db.bodyEntries.toArray(),
    settings: await db.settings.toArray(),
  }))
}

/**
 * Exporte en fichier JSON. Sur téléphone, on passe par le menu « Partager » natif
 * quand il sait gérer des fichiers (pratique pour l'envoyer vers Drive, Mail…),
 * sinon on déclenche un téléchargement classique.
 */
export async function exportToFile(): Promise<void> {
  const data = await exportData()
  // On n'enregistre pas la date d'export dans le fichier lui-même : elle est mise à jour juste après.
  const json = JSON.stringify(data, null, 2)
  const fileName = `muscu-sauvegarde-${toISODate(new Date())}.json`
  const file = new File([json], fileName, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Muscu' })
      await setSetting('lastExportAt', Date.now())
      return
    } catch (err) {
      // L'utilisateur a fermé le menu de partage : on ne fait rien.
      if (err instanceof DOMException && err.name === 'AbortError') return
      // Autre erreur : on se rabat sur le téléchargement.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Laisse le temps au navigateur de démarrer le téléchargement avant de libérer l'URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  await setSetting('lastExportAt', Date.now())
}

/** Lit et valide un fichier, sans rien écrire. @throws BackupError / SyntaxError */
export async function readBackupFile(file: File): Promise<BackupData> {
  const text = await file.text()
  return parseBackup(JSON.parse(text))
}

/** Remplace TOUTES les données par celles de la sauvegarde, en une seule transaction (tout ou rien). */
export async function replaceAllData(data: BackupData): Promise<void> {
  await db.transaction('rw', [db.exercises, db.programs, db.sessions, db.bodyEntries, db.settings], async () => {
    await Promise.all([
      db.exercises.clear(),
      db.programs.clear(),
      db.sessions.clear(),
      db.bodyEntries.clear(),
      db.settings.clear(),
    ])
    await db.exercises.bulkAdd(data.exercises)
    await db.programs.bulkAdd(data.programs)
    await db.sessions.bulkAdd(data.sessions)
    await db.bodyEntries.bulkAdd(data.bodyEntries)
    await db.settings.bulkAdd(data.settings)
  })
}
