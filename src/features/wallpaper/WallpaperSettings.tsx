import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { card } from '../../components/ui/styles'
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
    <section className={`${card} flex flex-col gap-3`}>
      <h2 className="text-lg font-bold">Fond d'écran</h2>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Une photo derrière l'app, visible à travers le verre. Elle reste sur ce téléphone et est incluse dans les sauvegardes.
      </p>
      {wallpaper && <img src={wallpaper} alt="Fond d'écran actuel" className="h-36 w-full rounded-2xl object-cover" />}
      <div className="flex gap-2">
        <Button className="flex-1" disabled={busy} onClick={() => fileInput.current?.click()}>
          <ImagePlus size={20} /> {busy ? 'Chargement…' : wallpaper ? 'Changer' : 'Choisir une photo'}
        </Button>
        {wallpaper && (
          <Button variant="secondary" aria-label="Retirer le fond d'écran" onClick={() => void setSetting('wallpaper', '')}>
            <Trash2 size={20} />
          </Button>
        )}
      </div>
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
      {error && <p className="text-sm font-semibold text-[#d4534f]">{error}</p>}
    </section>
  )
}
