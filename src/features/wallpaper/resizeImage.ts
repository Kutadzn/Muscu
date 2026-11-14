/**
 * Réduit une photo (souvent 4000 px et plusieurs Mo sur un téléphone) en JPEG d'au plus
 * `maxSize` px de côté, sous forme de data URL. Résultat : ~200-400 Ko, assez léger pour
 * être stocké dans IndexedDB et inclus dans le fichier de sauvegarde.
 */
export async function resizeImageToDataUrl(file: File, maxSize = 1600, quality = 0.82): Promise<string> {
  // createImageBitmap décode l'image et respecte l'orientation EXIF des photos de téléphone
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', quality)
}
