import { describe, expect, it } from 'vitest';
import {
  bmi,
  bmiVerdict,
  bodyFatVerdict,
  deurenbergBodyFat,
  ffmi,
  healthyWeightRange,
  heartZones,
  maxHeartRate,
  navyBodyFat,
  summarize,
  waistToHeight,
  waistToHeightVerdict,
  waistToHip,
  waistToHipVerdict,
  waistVerdict,
  waterLitres,
} from '../health';

describe('IMC', () => {
  it('calcule poids / taille²', () => {
    expect(bmi(70, 175)).toBeCloseTo(22.86, 2);
  });

  it('suit les classes de l’OMS, bornes comprises', () => {
    expect(bmiVerdict(16).label).toBe('Maigreur marquée');
    expect(bmiVerdict(18.4).label).toBe('Maigreur');
    expect(bmiVerdict(18.5).label).toBe('Corpulence normale');
    expect(bmiVerdict(24.9).level).toBe('bon');
    expect(bmiVerdict(25).label).toBe('Surpoids');
    expect(bmiVerdict(30).label).toBe('Obésité modérée');
    expect(bmiVerdict(41).label).toBe('Obésité morbide');
  });

  it('donne la fourchette de poids de forme', () => {
    expect(healthyWeightRange(180)).toEqual({ min: 59.9, max: 80.7 });
  });
});

describe('tour de taille', () => {
  it('applique des seuils différents selon le sexe', () => {
    expect(waistVerdict(90, 'M').level).toBe('bon');
    expect(waistVerdict(95, 'M').level).toBe('attention');
    expect(waistVerdict(102, 'M').level).toBe('risque');
    expect(waistVerdict(85, 'F').level).toBe('attention');
    expect(waistVerdict(88, 'F').level).toBe('risque');
  });

  it('rapport taille / hauteur : repère 0,5', () => {
    expect(waistToHeight(85, 180)).toBeCloseTo(0.472, 3);
    expect(waistToHeightVerdict(0.47).level).toBe('bon');
    expect(waistToHeightVerdict(0.55).level).toBe('attention');
    expect(waistToHeightVerdict(0.62).level).toBe('risque');
  });

  it('rapport taille / hanches : seuils OMS', () => {
    expect(waistToHip(90, 100)).toBeCloseTo(0.9, 5);
    expect(waistToHipVerdict(0.89, 'M').level).toBe('bon');
    expect(waistToHipVerdict(0.9, 'M').level).toBe('attention');
    expect(waistToHipVerdict(0.86, 'F').level).toBe('attention');
  });
});

describe('masse grasse', () => {
  it('formule US Navy, homme', () => {
    // 180 cm, taille 85, cou 38 : ~16 %.
    const bf = navyBodyFat('M', 180, 85, 38);
    expect(bf).not.toBeNull();
    expect(bf!).toBeGreaterThan(14);
    expect(bf!).toBeLessThan(18);
  });

  it('formule US Navy, femme : exige les hanches', () => {
    expect(navyBodyFat('F', 165, 72, 33)).toBeNull();
    const bf = navyBodyFat('F', 165, 72, 33, 98);
    expect(bf!).toBeGreaterThan(22);
    expect(bf!).toBeLessThan(30);
  });

  it('refuse des mesures incohérentes', () => {
    expect(navyBodyFat('M', 180, 35, 40)).toBeNull();
  });

  it('Deurenberg depuis l’IMC', () => {
    expect(deurenbergBodyFat(22.9, 30, 'M')).toBe(18.2);
  });

  it('catégories ACE', () => {
    expect(bodyFatVerdict(12, 'M').label).toBe('Athlétique');
    expect(bodyFatVerdict(16, 'M').label).toBe('Forme');
    expect(bodyFatVerdict(27, 'M').level).toBe('risque');
    expect(bodyFatVerdict(23, 'F').label).toBe('Forme');
  });
});

describe('FFMI', () => {
  it('masse maigre et indice normalisé à 1,80 m', () => {
    const r = ffmi(80, 180, 15);
    expect(r.lean).toBe(68);
    expect(r.ffmi).toBeCloseTo(21, 0);
    expect(r.normalized).toBe(r.ffmi);
  });
});

describe('cœur et eau', () => {
  it('FC max de Tanaka', () => {
    expect(maxHeartRate(30)).toBe(187);
  });

  it('cinq zones contiguës', () => {
    const zones = heartZones(30);
    expect(zones).toHaveLength(5);
    expect(zones[4]!.max).toBe(187);
    for (let i = 1; i < zones.length; i++) expect(zones[i]!.min).toBe(zones[i - 1]!.max);
  });

  it('eau : 30 à 35 ml/kg, plus l’entraînement', () => {
    expect(waterLitres(80)).toEqual({ min: 2.4, max: 2.8 });
    expect(waterLitres(80, 1)).toEqual({ min: 2.9, max: 3.3 });
  });
});

describe('bilan', () => {
  it('ignore les indicateurs informatifs', () => {
    expect(
      summarize([
        { level: 'bon', label: '' },
        { level: 'attention', label: '' },
        { level: 'info', label: '' },
        { level: 'bon', label: '' },
      ]),
    ).toEqual({ bon: 2, attention: 1, risque: 0 });
  });
});
