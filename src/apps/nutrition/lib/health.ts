/**
 * Indicateurs de santé (ajout Muscu, onglet Santé).
 *
 * Calculs purs, sans I/O : IMC, poids de forme, tour de taille et rapports
 * (taille/hauteur, taille/hanches), masse grasse estimée (formule de la US Navy
 * ou de Deurenberg), indice de masse maigre (FFMI), fréquence cardiaque
 * maximale et zones, besoin en eau. Les seuils sont ceux de l'OMS et des
 * références citées sur chaque fonction.
 *
 * Ce sont des REPÈRES de population, pas un diagnostic : l'IMC, par exemple,
 * surestime la corpulence d'un pratiquant musclé. L'interface le rappelle.
 */

import type { Sex } from '@nutrition/types';

/** Verdict d'un indicateur, du plus rassurant au plus préoccupant. */
export type Level = 'bon' | 'attention' | 'risque' | 'info';

export interface Verdict {
  level: Level;
  label: string;
}

const round1 = (x: number) => Math.round(x * 10) / 10;

/* ---------------------------------------------------------------------------
 *  IMC
 * ------------------------------------------------------------------------- */

/** Indice de masse corporelle : poids (kg) / taille (m)². */
export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** Classes de l'OMS (adulte). */
export const BMI_CLASSES: ReadonlyArray<{ max: number; label: string; level: Level }> = [
  { max: 16.5, label: 'Maigreur marquée', level: 'risque' },
  { max: 18.5, label: 'Maigreur', level: 'attention' },
  { max: 25, label: 'Corpulence normale', level: 'bon' },
  { max: 30, label: 'Surpoids', level: 'attention' },
  { max: 35, label: 'Obésité modérée', level: 'risque' },
  { max: 40, label: 'Obésité sévère', level: 'risque' },
  { max: Infinity, label: 'Obésité morbide', level: 'risque' },
];

export function bmiVerdict(value: number): Verdict {
  const c = BMI_CLASSES.find((k) => value < k.max) ?? BMI_CLASSES[BMI_CLASSES.length - 1];
  return { level: c.level, label: c.label };
}

/** Fourchette de poids pour une corpulence normale (IMC 18,5 à 24,9) à cette taille. */
export function healthyWeightRange(heightCm: number): { min: number; max: number } {
  const m2 = (heightCm / 100) ** 2;
  return { min: round1(18.5 * m2), max: round1(24.9 * m2) };
}

/* ---------------------------------------------------------------------------
 *  Tour de taille et rapports
 * ------------------------------------------------------------------------- */

/** Tour de taille : seuils OMS / HAS du risque cardio-métabolique. */
export function waistVerdict(waistCm: number, sex: Sex): Verdict {
  const [raised, high] = sex === 'M' ? [94, 102] : [80, 88];
  if (waistCm >= high) return { level: 'risque', label: 'Risque élevé' };
  if (waistCm >= raised) return { level: 'attention', label: 'Risque accru' };
  return { level: 'bon', label: 'Sous le seuil de risque' };
}

/** Rapport tour de taille / taille. Repère simple : rester sous 0,5. */
export function waistToHeight(waistCm: number, heightCm: number): number {
  return waistCm / heightCm;
}

export function waistToHeightVerdict(ratio: number): Verdict {
  if (ratio >= 0.6) return { level: 'risque', label: 'Risque élevé' };
  if (ratio >= 0.5) return { level: 'attention', label: 'Risque accru' };
  if (ratio < 0.4) return { level: 'attention', label: 'Très mince' };
  return { level: 'bon', label: 'Bon équilibre' };
}

/** Rapport tour de taille / tour de hanches (OMS : risque au-delà de 0,90 homme, 0,85 femme). */
export function waistToHip(waistCm: number, hipsCm: number): number {
  return waistCm / hipsCm;
}

export function waistToHipVerdict(ratio: number, sex: Sex): Verdict {
  const limit = sex === 'M' ? 0.9 : 0.85;
  return ratio >= limit
    ? { level: 'attention', label: 'Graisse surtout abdominale' }
    : { level: 'bon', label: 'Répartition favorable' };
}

/* ---------------------------------------------------------------------------
 *  Masse grasse
 * ------------------------------------------------------------------------- */

/**
 * Masse grasse, formule de la US Navy (Hodgdon et Beckett, 1984), mesures en cm.
 * Homme : taille et cou. Femme : taille, hanches et cou. `null` si les mesures
 * sont incohérentes (cou plus large que la taille…).
 */
export function navyBodyFat(
  sex: Sex,
  heightCm: number,
  waistCm: number,
  neckCm: number,
  hipsCm?: number,
): number | null {
  if (sex === 'M') {
    if (waistCm - neckCm <= 0) return null;
    const bf = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
    return Number.isFinite(bf) && bf > 0 && bf < 70 ? round1(bf) : null;
  }
  if (hipsCm === undefined || waistCm + hipsCm - neckCm <= 0) return null;
  const bf =
    495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipsCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  return Number.isFinite(bf) && bf > 0 && bf < 70 ? round1(bf) : null;
}

/**
 * Masse grasse estimée depuis l'IMC (Deurenberg, 1991). Grossière, et fausse
 * chez les sportifs musclés : utilisée seulement à défaut de mieux.
 */
export function deurenbergBodyFat(bmiValue: number, ageYears: number, sex: Sex): number {
  return round1(1.2 * bmiValue + 0.23 * ageYears - 10.8 * (sex === 'M' ? 1 : 0) - 5.4);
}

/** Catégories de l'American Council on Exercise. */
export function bodyFatVerdict(pct: number, sex: Sex): Verdict {
  const t = sex === 'M' ? [6, 14, 18, 25] : [14, 21, 25, 32];
  if (pct < t[0]) return { level: 'attention', label: 'Masse grasse essentielle (très bas)' };
  if (pct < t[1]) return { level: 'bon', label: 'Athlétique' };
  if (pct < t[2]) return { level: 'bon', label: 'Forme' };
  if (pct < t[3]) return { level: 'attention', label: 'Moyenne' };
  return { level: 'risque', label: 'Élevée' };
}

/* ---------------------------------------------------------------------------
 *  Masse maigre (FFMI)
 * ------------------------------------------------------------------------- */

/**
 * Indice de masse maigre (Kouri et al., 1995), normalisé à 1,80 m.
 * Repère de musculature : ~18-20 moyen, 22-23 très entraîné, 25 limite
 * naturelle souvent citée chez l'homme.
 */
export function ffmi(weightKg: number, heightCm: number, bodyFatPct: number): { lean: number; ffmi: number; normalized: number } {
  const lean = weightKg * (1 - bodyFatPct / 100);
  const m = heightCm / 100;
  const value = lean / (m * m);
  return { lean: round1(lean), ffmi: round1(value), normalized: round1(value + 6.1 * (1.8 - m)) };
}

export function ffmiVerdict(normalized: number, sex: Sex): Verdict {
  const t = sex === 'M' ? [18, 20, 22, 25] : [14, 16, 18, 21];
  if (normalized < t[0]) return { level: 'info', label: 'Peu musclé' };
  if (normalized < t[1]) return { level: 'info', label: 'Moyen' };
  if (normalized < t[2]) return { level: 'bon', label: 'Au-dessus de la moyenne' };
  if (normalized < t[3]) return { level: 'bon', label: 'Très entraîné' };
  return { level: 'info', label: 'Exceptionnel' };
}

/* ---------------------------------------------------------------------------
 *  Cœur et hydratation
 * ------------------------------------------------------------------------- */

/** Fréquence cardiaque maximale théorique (Tanaka, 2001) : 208 − 0,7 × âge. */
export function maxHeartRate(ageYears: number): number {
  return Math.round(208 - 0.7 * ageYears);
}

export interface HeartZone {
  zone: number;
  label: string;
  min: number;
  max: number;
  use: string;
}

/** Cinq zones en pourcentage de la FC max. */
export function heartZones(ageYears: number): HeartZone[] {
  const max = maxHeartRate(ageYears);
  const z = (zone: number, label: string, lo: number, hi: number, use: string): HeartZone => ({
    zone,
    label,
    min: Math.round(max * lo),
    max: Math.round(max * hi),
    use,
  });
  return [
    z(1, 'Récupération', 0.5, 0.6, 'Échauffement, retour au calme'),
    z(2, 'Endurance', 0.6, 0.7, 'Cardio long, brûle les graisses'),
    z(3, 'Tempo', 0.7, 0.8, 'Améliore le souffle'),
    z(4, 'Seuil', 0.8, 0.9, 'Effort dur, fractionné'),
    z(5, 'Maximum', 0.9, 1, 'Sprints très courts'),
  ];
}

/**
 * Eau à boire par jour, boissons seulement : 30 à 35 ml par kg, plus ~0,5 L
 * par heure d'entraînement. Arrondi à 0,1 L.
 */
export function waterLitres(weightKg: number, trainingHours = 0): { min: number; max: number } {
  return {
    min: round1((weightKg * 30) / 1000 + trainingHours * 0.5),
    max: round1((weightKg * 35) / 1000 + trainingHours * 0.5),
  };
}

/* ---------------------------------------------------------------------------
 *  Bilan
 * ------------------------------------------------------------------------- */

/** Compte les verdicts par niveau (les « info » ne comptent pas). */
export function summarize(verdicts: Verdict[]): { bon: number; attention: number; risque: number } {
  return verdicts.reduce(
    (acc, v) => {
      if (v.level !== 'info') acc[v.level] += 1;
      return acc;
    },
    { bon: 0, attention: 0, risque: 0 },
  );
}
