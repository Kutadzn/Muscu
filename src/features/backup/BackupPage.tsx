import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { Stepper } from '../../components/ui/Stepper'
import { card } from '../../components/ui/styles'
import { exportToFile, readBackupFile, replaceAllData } from '../../data/backupRepo'
import { SETTINGS, setSetting } from '../../data/settingsRepo'
import { BackupError } from '../../domain/backup'
import { formatDateLong, formatSeconds, plural } from '../../domain/format'
import { useSetting } from '../../hooks/useData'
import { WallpaperSettings } from '../wallpaper/WallpaperSettings'

type Status = { kind: 'ok' | 'error'; text: string } | null

/** Export / import JSON et réglages. */
export function BackupPage() {
  const confirm = useConfirm()
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>(null)
  const lastExportAt = useSetting('lastExportAt')
  const restSeconds = useSetting('restSeconds') ?? SETTINGS.restSeconds
  const autoRest = useSetting('autoRestTimer') ?? SETTINGS.autoRestTimer

  const doExport = async () => {
    try {
      await exportToFile()
      setStatus({ kind: 'ok', text: 'Sauvegarde exportée ✓' })
    } catch {
      setStatus({ kind: 'error', text: 'L’export a échoué.' })
    }
  }

  const doImport = async (file: File) => {
    try {
      const data = await readBackupFile(file)
      const ok = await confirm({
        title: 'Remplacer toutes les données ?',
        message: `Ce fichier contient ${plural(data.sessions.length, 'séance')} et ${plural(data.programs.length, 'programme')}. Tes données actuelles seront remplacées.`,
        confirmLabel: 'Remplacer',
        danger: true,
      })
      if (!ok) return
      await replaceAllData(data)
      setStatus({ kind: 'ok', text: 'Données importées ✓' })
    } catch (err) {
      const text =
        err instanceof BackupError ? err.message : err instanceof SyntaxError ? 'Ce fichier n’est pas un JSON valide.' : 'L’import a échoué.'
      setStatus({ kind: 'error', text })
    }
  }

  return (
    <>
      <PageHeader title="Sauvegarde" back backTo="/plus" />
      <div className="flex flex-col gap-4 px-4 pb-6">
        <section className={`${card} flex flex-col gap-3`}>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            Tes données sont stockées <strong>uniquement dans ce navigateur</strong>. Si tu vides les données du navigateur
            ou changes de téléphone, elles sont perdues : exporte régulièrement un fichier de sauvegarde (Drive, mail…).
          </p>
          <p className="text-sm text-zinc-500">
            Dernier export :{' '}
            <strong>{lastExportAt ? formatDateLong(lastExportAt) : 'jamais'}</strong>
          </p>
          <Button size="lg" block onClick={() => void doExport()}>
            <Download size={22} /> Exporter mes données
          </Button>
          <Button size="lg" variant="secondary" block onClick={() => fileInput.current?.click()}>
            <Upload size={22} /> Importer une sauvegarde
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = '' // permet de réimporter le même fichier
              if (file) void doImport(file)
            }}
          />
          {status && (
            <p className={`text-center font-bold ${status.kind === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`} role="status">
              {status.text}
            </p>
          )}
        </section>

        <WallpaperSettings />

        <section className={`${card} flex flex-col gap-4`}>
          <h2 className="text-lg font-black">Minuteur de repos</h2>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">Durée par défaut</span>
            <span className="tabular font-black">{formatSeconds(restSeconds)}</span>
          </div>
          <div className="flex justify-center">
            <Stepper
              label="Durée de repos en secondes"
              value={restSeconds}
              step={15}
              min={15}
              normalize={(n) => Math.round(n)}
              onChange={(v) => void setSetting('restSeconds', v)}
            />
          </div>
          <label className="flex items-center justify-between gap-3">
            <span className="font-semibold">Démarrer à chaque série validée</span>
            <input
              type="checkbox"
              className="size-6 accent-accent"
              checked={autoRest}
              onChange={(e) => void setSetting('autoRestTimer', e.target.checked)}
            />
          </label>
        </section>
      </div>
    </>
  )
}
