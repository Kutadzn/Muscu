/**
 * La photo perso du fond d'ecran, gardee dans ce navigateur.
 *
 * On la reduit avant de la ranger : 2400 px de cote suffisent a couvrir un
 * ecran, et le stockage local du navigateur ne tient que quelques Mo. Elle est
 * gardee en data: URL, la seule forme d'image locale que la politique de
 * securite du site autorise (img-src 'self' data:).
 */
const KEY = 'dashboard:photo';
const MAX = 2400;

export function loadPhoto(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function storePhoto(url: string | null): void {
  if (url === null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, url);
}

/** Lit une image choisie par l'utilisateur et la reduit en JPEG. */
export async function shrinkPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Ce fichier n’est pas une image.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Image illisible (format non pris en charge par le navigateur).');
  });
  const k = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // On baisse la qualite jusqu'a tenir sous ~3,5 Mo de texte.
  for (const q of [0.86, 0.78, 0.68, 0.55]) {
    const url = canvas.toDataURL('image/jpeg', q);
    if (url.length < 3_500_000) return url;
  }
  throw new Error('Image trop lourde, même réduite.');
}
