/**
 * Onglet Santé (ajout Muscu) : bilan chiffré à partir du profil, de la dernière
 * pesée et des mensurations. IMC, poids de forme, tour de taille et rapports,
 * masse grasse, masse maigre (FFMI), métabolisme, cœur, hydratation.
 *
 * Tous les calculs sont dans lib/health.ts (testés). Ici, seulement l'affichage
 * et la saisie des mensurations utiles (taille, hanches, cou).
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Droplets, Flame, HeartPulse, Ruler, Scale, UserRound, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@nutrition/components/layout/PageHeader';
import { Button, Card, NumberInput, Sheet } from '@nutrition/components/ui';
import { useProfileStore } from '@nutrition/store/profileStore';
import { useWeightStore } from '@nutrition/store/weightStore';
import { useUIStore } from '@nutrition/store/uiStore';
import { bmr, tdee } from '@nutrition/lib/nutrition';
import { todayKey } from '@nutrition/lib/dates';
import type { Measurement, MeasurementType } from '@nutrition/types';
import {
  BMI_CLASSES,
  bmi,
  bmiVerdict,
  bodyFatVerdict,
  deurenbergBodyFat,
  ffmi,
  ffmiVerdict,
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
  type Level,
  type Verdict,
} from '@nutrition/lib/health';

const LEVEL_COLOR: Record<Level, string> = {
  bon: '#34C759',
  attention: '#FF9500',
  risque: '#FF3B30',
  info: '#0A84FF',
};

const fmt = (x: number, digits = 1) =>
  x.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Dernière valeur saisie d'une mensuration. */
function latest(measurements: Measurement[], type: MeasurementType): Measurement | undefined {
  return measurements
    .filter((m) => m.type === type)
    .reduce<Measurement | undefined>((best, m) => (!best || m.date >= best.date ? m : best), undefined);
}

export function HealthPage() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const weights = useWeightStore((s) => s.weights);
  const measurements = useWeightStore((s) => s.measurements);
  const [editing, setEditing] = useState(false);

  const lastWeigh = useMemo(
    () => weights.reduce<(typeof weights)[number] | undefined>((b, w) => (!b || w.date >= b.date ? w : b), undefined),
    [weights],
  );

  if (!profile) {
    return (
      <div className="space-y-3 px-4 pb-6">
        <PageHeader title="Santé" />
        <Card>
          <p className="text-[15px]">Renseigne d’abord ton profil (taille, âge, sexe) dans l’onglet Plan.</p>
          <Button className="mt-3" onClick={() => navigate('/plan')}>Ouvrir le Plan</Button>
        </Card>
      </div>
    );
  }

  const { sex, ageYears, heightCm } = profile;
  const weightKg = lastWeigh?.kg ?? profile.weightKg;
  const waist = latest(measurements, 'waist')?.value;
  const hips = latest(measurements, 'hips')?.value;
  const neck = latest(measurements, 'neck')?.value;

  const bmiValue = bmi(weightKg, heightCm);
  const bmiV = bmiVerdict(bmiValue);
  const range = healthyWeightRange(heightCm);

  // Masse grasse : mesurée (balance) > formule US Navy (mensurations) > estimation par l'IMC.
  const measuredBf = lastWeigh?.bodyFatPct ?? profile.bodyFatPct;
  const navyBf = waist !== undefined && neck !== undefined ? navyBodyFat(sex, heightCm, waist, neck, hips) : null;
  const bf =
    measuredBf !== undefined
      ? { value: measuredBf, source: 'mesurée par ta balance' }
      : navyBf !== null
        ? { value: navyBf, source: 'estimée avec tes mensurations (formule US Navy)' }
        : { value: deurenbergBodyFat(bmiValue, ageYears, sex), source: 'estimée depuis ton IMC (approximatif)' };
  const bfV = bodyFatVerdict(bf.value, sex);
  const lean = ffmi(weightKg, heightCm, bf.value);
  const leanV = ffmiVerdict(lean.normalized, sex);

  const waistV = waist !== undefined ? waistVerdict(waist, sex) : undefined;
  const whtr = waist !== undefined ? waistToHeight(waist, heightCm) : undefined;
  const whtrV = whtr !== undefined ? waistToHeightVerdict(whtr) : undefined;
  const whr = waist !== undefined && hips !== undefined ? waistToHip(waist, hips) : undefined;
  const whrV = whr !== undefined ? waistToHipVerdict(whr, sex) : undefined;

  const verdicts: Verdict[] = [bmiV, bfV, ...[waistV, whtrV, whrV].filter((v): v is Verdict => v !== undefined)];
  const summary = summarize(verdicts);

  const base = bmr({ ...profile, weightKg, bodyFatPct: measuredBf });
  const total = tdee({ ...profile, weightKg, bodyFatPct: measuredBf });
  const water = waterLitres(weightKg, 1);
  const zones = heartZones(ageYears);

  return (
    <div className="space-y-3 px-4 pb-6">
      <PageHeader title="Santé" subtitle="Ton bilan chiffré" />

      {/* Bilan global */}
      <Card>
        <div className="flex items-center gap-3">
          <Tile Icon={HeartPulse} color="#FF375F" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[17px] font-extrabold">
              {summary.risque > 0
                ? 'Quelques points à surveiller'
                : summary.attention > 0
                  ? 'Plutôt bien, avec des points d’attention'
                  : 'Tous les indicateurs sont au vert'}
            </p>
            <p className="text-[13px] text-text-muted">
              {sex === 'M' ? 'Homme' : 'Femme'} · {ageYears} ans · {fmt(heightCm / 100, 2)} m · {fmt(weightKg)} kg
            </p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Count n={summary.bon} label="au vert" level="bon" />
          <Count n={summary.attention} label="à surveiller" level="attention" />
          <Count n={summary.risque} label="à risque" level="risque" />
        </div>
        <button
          type="button"
          onClick={() => navigate('/plan')}
          className="pressable mt-3 text-[13px] font-semibold text-brand"
        >
          Modifier taille, âge ou sexe dans le Plan
        </button>
      </Card>

      {/* IMC */}
      <Metric
        Icon={Scale}
        color="#0A84FF"
        title="IMC"
        value={fmt(bmiValue)}
        verdict={bmiV}
        footer={
          <>
            <BmiGauge value={bmiValue} />
            <p className="mt-3 text-[13px] leading-snug text-text-muted">
              Poids de forme pour ta taille : <b className="text-text">{fmt(range.min)} à {fmt(range.max)} kg</b>{' '}
              (IMC 18,5 à 24,9). L’IMC ne distingue pas le muscle de la graisse : si tu es musclé, il te
              surestime. Regarde aussi ta masse grasse et ton tour de taille.
            </p>
          </>
        }
      />

      {/* Tour de taille */}
      <Card>
        <Head Icon={Ruler} color="#AF52DE" title="Tour de taille et répartition" />
        {waist === undefined ? (
          <p className="mt-2 text-[14px] leading-snug text-text-muted">
            Le tour de taille dit mieux que l’IMC où se loge la graisse, et c’est la graisse du ventre qui
            pèse sur le cœur. Mesure-le au niveau du nombril, ventre relâché.
          </p>
        ) : (
          <div className="mt-2 divide-y divide-border">
            <Row label="Tour de taille" value={`${fmt(waist, 0)} cm`} verdict={waistV!} hint={sex === 'M' ? 'Seuils : 94 et 102 cm' : 'Seuils : 80 et 88 cm'} />
            <Row label="Taille / hauteur" value={fmt(whtr!, 2)} verdict={whtrV!} hint="Repère : rester sous 0,50" />
            {whr !== undefined ? (
              <Row label="Taille / hanches" value={fmt(whr, 2)} verdict={whrV!} hint={sex === 'M' ? 'Seuil OMS : 0,90' : 'Seuil OMS : 0,85'} />
            ) : (
              <p className="py-2 text-[13px] text-text-muted">Ajoute ton tour de hanches pour le rapport taille / hanches.</p>
            )}
          </div>
        )}
        <Button variant="tinted" size="sm" className="mt-3" onClick={() => setEditing(true)}>
          {waist === undefined ? 'Ajouter mes mensurations' : 'Mettre à jour mes mensurations'}
        </Button>
      </Card>

      {/* Masse grasse et masse maigre */}
      <Metric
        Icon={Activity}
        color="#FF9500"
        title="Masse grasse"
        value={`${fmt(bf.value)} %`}
        verdict={bfV}
        footer={
          <>
            <p className="mt-1 text-[13px] text-text-muted">Valeur {bf.source}.</p>
            {measuredBf === undefined && navyBf === null && (
              <p className="mt-1 text-[13px] text-text-muted">
                Pour une estimation plus fiable, ajoute ton tour de taille et ton tour de cou
                {sex === 'F' ? ' (et de hanches)' : ''}.
              </p>
            )}
            <div className="mt-3 divide-y divide-border">
              <Row label="Masse maigre" value={`${fmt(lean.lean)} kg`} />
              <Row label="Indice de masse maigre (FFMI)" value={fmt(lean.normalized)} verdict={leanV} hint="Normalisé à 1,80 m. Repère de musculature." />
            </div>
          </>
        }
      />

      {/* Énergie */}
      <Card>
        <Head Icon={Flame} color="#FF3B30" title="Énergie" />
        <div className="mt-2 divide-y divide-border">
          <Row label="Métabolisme de base" value={`${Math.round(base)} kcal`} hint={measuredBf !== undefined ? 'Formule Katch-McArdle (masse maigre)' : 'Formule Mifflin-St Jeor'} />
          <Row label="Dépense totale estimée" value={`${Math.round(total)} kcal`} hint="Avec ton niveau d’activité (onglet Plan)" />
        </div>
      </Card>

      {/* Cœur */}
      <Card>
        <Head Icon={HeartPulse} color="#FF2D55" title="Fréquence cardiaque" />
        <p className="mt-1 text-[13px] text-text-muted">
          Maximum théorique : <b className="text-text">{maxHeartRate(ageYears)} bpm</b> (formule de Tanaka, 208 − 0,7 × âge).
        </p>
        <ul className="mt-2 space-y-1.5">
          {zones.map((z, i) => (
            <li key={z.zone} className="flex items-center gap-3">
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-[13px] font-extrabold text-white"
                style={{ backgroundColor: ZONE_COLORS[i] }}
              >
                {z.zone}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">{z.label}</span>
                <span className="block text-[12px] text-text-muted">{z.use}</span>
              </span>
              <span className="num shrink-0 text-[14px] font-bold">
                {z.min}–{z.max}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Hydratation */}
      <Card>
        <Head Icon={Droplets} color="#32ADE6" title="Hydratation" />
        <p className="mt-2 text-[14px] leading-snug">
          Vise <b>{fmt(water.min)} à {fmt(water.max)} L</b> de boissons les jours d’entraînement (30 à 35 ml par kg,
          plus environ 0,5 L par heure de sport).
        </p>
      </Card>

      <p className="px-1 text-[12px] leading-snug text-text-faint">
        Ces indicateurs sont des repères de population (OMS, ACE, US Navy, Tanaka), pas un diagnostic. Pour une
        question de santé, parle-en à un médecin.
      </p>

      <MeasurementsSheet open={editing} onClose={() => setEditing(false)} sex={sex} initial={{ waist, hips, neck }} />
    </div>
  );
}

const ZONE_COLORS = ['#8E8E93', '#34C759', '#FFCC00', '#FF9500', '#FF3B30'];

/* ------------------------------------------------------------------------- */

function Tile({ Icon, color }: { Icon: LucideIcon; color: string }) {
  return (
    <span
      aria-hidden
      className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-white"
      style={{ backgroundColor: color, boxShadow: 'inset 0 1px 0.5px rgb(255 255 255 / 0.35)' }}
    >
      <Icon size={20} strokeWidth={2.3} />
    </span>
  );
}

function Head({ Icon, color, title }: { Icon: LucideIcon; color: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <Tile Icon={Icon} color={color} />
      <h2 className="font-display text-[17px] font-extrabold">{title}</h2>
    </div>
  );
}

function Pill({ verdict }: { verdict: Verdict }) {
  const color = LEVEL_COLOR[verdict.level];
  return (
    <span
      className="inline-block rounded-full px-2 py-0.5 text-[12px] font-bold"
      style={{ color, backgroundColor: color + '24' }}
    >
      {verdict.label}
    </span>
  );
}

function Metric({
  Icon,
  color,
  title,
  value,
  verdict,
  footer,
}: {
  Icon: LucideIcon;
  color: string;
  title: string;
  value: string;
  verdict: Verdict;
  footer?: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Tile Icon={Icon} color={color} />
        <h2 className="min-w-0 flex-1 font-display text-[17px] font-extrabold">{title}</h2>
        <span className="num font-display text-[26px] font-black leading-none">{value}</span>
      </div>
      <div className="mt-2">
        <Pill verdict={verdict} />
      </div>
      {footer}
    </Card>
  );
}

function Row({ label, value, verdict, hint }: { label: string; value: string; verdict?: Verdict; hint?: string }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{label}</p>
        {hint && <p className="text-[12px] text-text-muted">{hint}</p>}
        {verdict && (
          <div className="mt-1">
            <Pill verdict={verdict} />
          </div>
        )}
      </div>
      <span className="num shrink-0 font-display text-[18px] font-extrabold">{value}</span>
    </div>
  );
}

function Count({ n, label, level }: { n: number; label: string; level: Level }) {
  const color = LEVEL_COLOR[level];
  return (
    <div className="rounded-xl py-2" style={{ backgroundColor: color + '1F' }}>
      <p className="num font-display text-[22px] font-black leading-none" style={{ color }}>
        {n}
      </p>
      <p className="mt-1 text-[11px] font-semibold text-text-muted">{label}</p>
    </div>
  );
}

/** Jauge de l'IMC de 15 à 40, colorée par classe de l'OMS, avec un repère. */
function BmiGauge({ value }: { value: number }) {
  const lo = 15;
  const hi = 40;
  const pos = (x: number) => ((Math.min(hi, Math.max(lo, x)) - lo) / (hi - lo)) * 100;
  let prev = lo;
  return (
    <div className="mt-3">
      <div className="relative flex h-2.5 overflow-hidden rounded-full">
        {BMI_CLASSES.map((c) => {
          const start = prev;
          const end = Math.min(c.max, hi);
          prev = end;
          if (end <= start) return null;
          return (
            <span
              key={c.label}
              style={{ width: `${pos(end) - pos(start)}%`, backgroundColor: LEVEL_COLOR[c.level] }}
            />
          );
        })}
      </div>
      <div className="relative h-4">
        <span
          className="absolute top-0.5 h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-text"
          style={{ left: `${pos(value)}%` }}
        />
      </div>
      {/* Graduations placées à leur vraie valeur sur la jauge. */}
      <div className="relative h-4 text-[11px] text-text-faint">
        {[15, 18.5, 25, 30, 40].map((t, i, all) => (
          <span
            key={t}
            className="absolute top-0"
            style={{
              left: pos(t) + "%",
              transform: i === 0 ? 'none' : i === all.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            {String(t).replace('.', ',')}
          </span>
        ))}
      </div>
    </div>
  );
}

function MeasurementsSheet({
  open,
  onClose,
  sex,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  sex: 'M' | 'F';
  initial: { waist?: number; hips?: number; neck?: number };
}) {
  const addMeasurement = useWeightStore((s) => s.addMeasurement);
  const toast = useUIStore((s) => s.toast);
  const [waist, setWaist] = useState<number | ''>('');
  const [hips, setHips] = useState<number | ''>('');
  const [neck, setNeck] = useState<number | ''>('');

  // Pré-remplit à chaque ouverture avec les dernières valeurs.
  useEffect(() => {
    if (!open) return;
    setWaist(initial.waist ?? '');
    setHips(initial.hips ?? '');
    setNeck(initial.neck ?? '');
  }, [open, initial.waist, initial.hips, initial.neck]);

  const save = async () => {
    const date = todayKey();
    const entries: Array<[MeasurementType, number | '', number | undefined]> = [
      ['waist', waist, initial.waist],
      ['hips', hips, initial.hips],
      ['neck', neck, initial.neck],
    ];
    for (const [type, value, before] of entries) {
      if (typeof value === 'number' && value > 0 && value !== before) await addMeasurement({ date, type, value });
    }
    toast('Mensurations enregistrées', 'success');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Mensurations">
      <div className="space-y-4">
        <NumberInput label="Tour de taille" hint="Au niveau du nombril, ventre relâché" value={waist} onChange={setWaist} suffix="cm" step={0.5} min={30} max={250} />
        <NumberInput
          label="Tour de hanches"
          hint={sex === 'F' ? 'Au plus large des fesses (utile pour la masse grasse)' : 'Au plus large des fesses'}
          value={hips}
          onChange={setHips}
          suffix="cm"
          step={0.5}
          min={30}
          max={250}
        />
        <NumberInput label="Tour de cou" hint="Juste sous la pomme d’Adam" value={neck} onChange={setNeck} suffix="cm" step={0.5} min={20} max={80} />
        <Button block onClick={save} disabled={typeof waist !== 'number' && typeof hips !== 'number' && typeof neck !== 'number'}>
          Enregistrer
        </Button>
        <p className="flex items-center gap-2 text-[12px] text-text-muted">
          <UserRound size={14} /> Mesure-toi le matin, toujours au même endroit, mètre souple bien à plat.
        </p>
      </div>
    </Sheet>
  );
}
