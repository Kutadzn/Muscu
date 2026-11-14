import { db } from './db'

/** Réglages connus et leur type. */
interface SettingTypes {
  lastExportAt: number
  restSeconds: number
  autoRestTimer: boolean
  wallpaper: string
}

/** Valeurs par défaut des réglages. */
export const SETTINGS: SettingTypes = {
  /** Timestamp du dernier export JSON (0 = jamais). */
  lastExportAt: 0,
  /** Durée de repos par défaut entre deux séries, en secondes. */
  restSeconds: 90,
  /** Démarrer le minuteur de repos automatiquement à la validation d'une série. */
  autoRestTimer: true,
  /** Photo de fond d'écran (data URL JPEG réduite), vide = fond neutre. */
  wallpaper: '',
}

export type SettingKey = keyof SettingTypes
/** Type de la valeur d'un réglage (number pour lastExportAt, boolean pour autoRestTimer…). */
export type SettingValue<K extends SettingKey> = SettingTypes[K]

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const row = await db.settings.get(key)
  // Le type stocké peut ne pas correspondre (fichier importé modifié à la main…) : on vérifie.
  return row && typeof row.value === typeof SETTINGS[key] ? (row.value as SettingValue<K>) : SETTINGS[key]
}

export async function setSetting<K extends SettingKey>(key: K, value: SettingValue<K>): Promise<void> {
  await db.settings.put({ key, value })
}
