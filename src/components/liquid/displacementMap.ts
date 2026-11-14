/**
 * Carte de déplacement de l'effet « Liquid Glass » (réfraction sur les bords).
 *
 * Une vraie plaque de verre bombée dévie la lumière près de ses bords : ce qu'on voit
 * à travers le bord semble « aspiré » vers l'intérieur. On imite ça avec le filtre SVG
 * `feDisplacementMap`, qui lit une image de référence : pour chaque pixel, le canal
 * ROUGE dit de combien décaler horizontalement, le canal VERT verticalement
 * (128 = pas de décalage, 255 = décalage max dans un sens, 0 dans l'autre).
 *
 * Ce fichier calcule cette image (sans navigateur : fonctions pures, testées).
 */

/**
 * Distance signée d'un point au bord d'un rectangle arrondi (« SDF »).
 * Négative à l'intérieur, nulle sur le bord, positive à l'extérieur.
 * Coordonnées en pixels depuis le coin haut-gauche.
 */
export function roundedRectSdf(x: number, y: number, width: number, height: number, radius: number): number {
  const r = Math.min(radius, width / 2, height / 2)
  // On se ramène au quart haut-droit d'un rectangle centré sur l'origine (symétrie)
  const px = Math.abs(x - width / 2)
  const py = Math.abs(y - height / 2)
  const qx = px - (width / 2 - r)
  const qy = py - (height / 2 - r)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inside = Math.min(Math.max(qx, qy), 0)
  return outside + inside - r
}

/**
 * Profil de la « bosse » du verre : 0 au cœur de la plaque, 1 tout contre le bord.
 * La courbe est douce au début puis s'accentue (comme le bord arrondi d'une lentille).
 */
function edgeStrength(distanceFromEdge: number, bezel: number): number {
  if (distanceFromEdge >= bezel) return 0
  const t = 1 - Math.max(0, distanceFromEdge) / bezel
  return t * t
}

/**
 * Pixels RGBA (4 octets par pixel) de la carte de déplacement.
 *
 * @param bezel largeur (px) de la zone de bord qui réfracte
 * @returns un tableau prêt pour `new ImageData(pixels, width, height)`
 */
export function displacementPixels(
  width: number,
  height: number,
  radius: number,
  bezel: number,
): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(new ArrayBuffer(width * height * 4))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Centre du pixel
      const cx = x + 0.5
      const cy = y + 0.5
      const d = roundedRectSdf(cx, cy, width, height, radius)
      const strength = edgeStrength(-d, bezel)

      let dx = 0
      let dy = 0
      if (strength > 0) {
        // Normale sortante = direction dans laquelle la distance augmente (gradient du SDF)
        const gx = roundedRectSdf(cx + 1, cy, width, height, radius) - roundedRectSdf(cx - 1, cy, width, height, radius)
        const gy = roundedRectSdf(cx, cy + 1, width, height, radius) - roundedRectSdf(cx, cy - 1, width, height, radius)
        const len = Math.hypot(gx, gy) || 1
        // On échantillonne VERS L'INTÉRIEUR (sens opposé à la normale) : effet loupe sur le bord
        dx = (-gx / len) * strength
        dy = (-gy / len) * strength
      }

      const i = (y * width + x) * 4
      pixels[i] = Math.round(128 + dx * 127) // R : décalage horizontal
      pixels[i + 1] = Math.round(128 + dy * 127) // G : décalage vertical
      pixels[i + 2] = 128
      pixels[i + 3] = 255
    }
  }
  return pixels
}
