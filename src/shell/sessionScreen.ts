/**
 * Vrai quand une seance en cours occupe l'ecran de Muscu.
 *
 * La coque est hors du routeur de Muscu (chaque section a le sien) : c'est
 * Muscu qui le publie ici, la coque s'en sert pour retirer le selecteur de
 * section pendant l'effort.
 */

import { create } from 'zustand';

export const useSessionScreen = create<{ visible: boolean }>(() => ({ visible: false }));
