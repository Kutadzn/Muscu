import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { Stepper } from '../../components/ui/Stepper'
import { List, ListRow, Section } from '../../components/ui/List'
import { Switch } from '../../components/ui/Switch'
import { exportToFile, readBackupFile, replaceAllData } from '../../data/backupRepo'
import { SETTINGS, setSetting } from '../../data/settingsRepo'
import { BackupError } from '../../domain/backup'
import { formatDateShort, formatSeconds, plural } from '../../domain/format'
import { useSetting } from '../../hooks/useData'
import { AppearanceSettings } from '../more/AppearanceSettings'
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
      <PageHeader title="Sauvegarde et réglages" back backTo="/plus" />
      <div className="flex flex-col gap-8 px-4">
        <AppearanceSettings />

        <Section
          title="Sauvegarde"
          footer="Tes données ne sont stockées que dans ce navigateur. Si tu effaces ses données ou changes de téléphone, elles sont perdues : exporte régulièrement un fichier (Drive, mail…)."
        >
          <List inset={52}>
            <ListRow
              onClick={() => void doExport()}
              leading={<Download size={20} className="text-accent" aria-hidden />}
              title={<span className="text-accent">Exporter mes données</span>}
              trailing={<span className="text-subhead">{lastExportAt ? `Dernier : ${formatDateShort(lastExportAt)}` : 'Jamais'}</span>}
            />
            <ListRow
              onClick={() => fileInput.current?.click()}
              leading={<Upload size={20} className="text-accent" aria-hidden />}
              title={<span className="text-accent">Importer une sauvegarde</span>}
            />
          </List>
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
            <p className={`animate-pop mt-3 px-4 text-subhead font-semibold ${status.kind === 'ok' ? 'text-success' : 'text-danger'}`} role="status">
              {status.text}
            </p>
          )}
        </Section>

        <WallpaperSettings />

        <Section title="Minuteur de repos" footer="Le minuteur démarre seul quand tu valides une série (hors échauffement).">
          <List>
            <li className="flex min-h-13 items-center gap-3 px-4 py-2">
              <span className="flex-1 text-body">Durée par défaut</span>
              <span className="tabular w-16 text-right font-rounded text-headline">{formatSeconds(restSeconds)}</span>
              <span className="w-32">
                <Stepper
                  compact
                  label="Durée de repos en secondes"
                  value={restSeconds}
                  step={15}
                  min={15}
                  normalize={(n) => Math.round(n)}
                  onChange={(v) => void setSetting('restSeconds', v)}
                />
              </span>
            </li>
            <li className="flex min-h-13 items-center gap-3 px-4 py-2">
              <span className="flex-1 text-body">Démarrer automatiquement</span>
              <Switch label="Démarrer le minuteur à chaque série validée" checked={autoRest} onChange={(v) => void setSetting('autoRestTimer', v)} />
            </li>
          </List>
        </Section>
      </div>
    </>
  )
}
