import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { List, ListRow, Section } from '../../components/ui/List'
import { setSetting } from '../../data/settingsRepo'
import { useSetting } from '../../hooks/useData'
import { resizeImageToDataUrl } from './resizeImage'

/** Réglage du fond d'écran : choisir une photo ou revenir au fond neutre. */
export function WallpaperSettings() {
  const wallpaper = useSetting('wallpaper')
  const fileInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const choose = async (file: File) => {
    setBusy(true)
    setError(null)
    try {
      await setSetting('wallpaper', await resizeImageToDataUrl(file))
    } catch {
      setError('Impossible de lire cette image.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title="Fond d'écran"
      footer="Une photo derrière l'app, visible à travers le verre. Elle reste sur ce téléphone et est incluse dans les sauvegardes."
    >
      {wallpaper && <img src={wallpaper} alt="Fond d'écran actuel" className="mb-3 h-40 w-full rounded-[22px] object-cover" />}
      <List inset={52}>
        <ListRow
          onClick={busy ? undefined : () => fileInput.current?.click()}
          leading={<ImagePlus size={20} className="text-accent" aria-hidden />}
          title={<span className="text-accent">{busy ? 'Chargement…' : wallpaper ? 'Changer de photo' : 'Choisir une photo'}</span>}
        />
        {wallpaper && (
          <ListRow
            onClick={() => void setSetting('wallpaper', '')}
            leading={<Trash2 size={20} className="text-danger" aria-hidden />}
            title={<span className="text-danger">Retirer le fond d'écran</span>}
          />
        )}
      </List>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void choose(file)
        }}
      />
      {error && <p className="mt-2 px-4 text-subhead font-semibold text-danger">{error}</p>}
    </Section>
  )
}
