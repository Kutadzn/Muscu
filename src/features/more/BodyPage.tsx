import { Check, ChevronRight, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { TrendChart } from '../../components/TrendChart'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { List, ListRow, Section } from '../../components/ui/List'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { card, input, label } from '../../components/ui/styles'
import { deleteBodyEntry, saveBodyEntry, type BodyInput } from '../../data/bodyRepo'
import { formatDateShort, formatKg, formatNumber, parseDecimal, parseISODate, toISODate } from '../../domain/format'
import type { BodyEntry } from '../../domain/types'
import { useBodyEntries } from '../../hooks/useData'

type MeasureKey = 'weightKg' | 'armCm' | 'chestCm' | 'waistCm'

interface Measure {
  key: MeasureKey
  label: string
  unit: string
  color: string
}

/** Le poids, mesure par défaut. */
const WEIGHT: Measure = { key: 'weightKg', label: 'Poids', unit: 'kg', color: '#059669' }

const MEASURES: readonly Measure[] = [
  WEIGHT,
  { key: 'armCm', label: 'Tour de bras', unit: 'cm', color: '#7c3aed' },
  { key: 'chestCm', label: 'Tour de poitrine', unit: 'cm', color: '#e11d48' },
  { key: 'waistCm', label: 'Tour de taille', unit: 'cm', color: '#ea580c' },
]

const fmt = (unit: string) => (v: number) => (unit === 'kg' ? formatKg(v) : `${formatNumber(v)} cm`)

/** Poids de corps et mensurations, avec courbes. */
export function BodyPage() {
  const entries = useBodyEntries()
  const confirm = useConfirm()
  const [measure, setMeasure] = useState<MeasureKey>('weightKg')

  const current = MEASURES.find((m) => m.key === measure) ?? WEIGHT
  const data = useMemo(
    () =>
      (entries ?? []).flatMap((e) => {
        const value = e[measure]
        return value === undefined ? [] : [{ date: parseISODate(e.date).getTime(), value }]
      }),
    [entries, measure],
  )
  const available = MEASURES.filter((m) => m.key === 'weightKg' || (entries ?? []).some((e) => e[m.key] !== undefined))

  return (
    <>
      <PageHeader title="Poids de corps" back backTo="/plus" />
      <div className="flex flex-col gap-4 px-4">
        <BodyForm />

        {available.length > 1 && (
          <Segmented
            label="Mesure affichée"
            value={measure}
            options={available.map((m) => ({ value: m.key, label: m.label.replace('Tour de ', '') }))}
            onChange={setMeasure}
          />
        )}

        <TrendChart title={current.label} data={data} color={current.color} format={fmt(current.unit)} />

        {entries && entries.length > 0 && (
          <Section title="Mesures" className="mt-4">
            <List>
              {[...entries].reverse().map((e) => (
                <ListRow
                  key={e.id}
                  title={<span className="tabular">{describe(e)}</span>}
                  subtitle={formatDateShort(parseISODate(e.date).getTime())}
                  trailing={
                    <button
                      type="button"
                      aria-label={`Supprimer la mesure du ${formatDateShort(parseISODate(e.date).getTime())}`}
                      className="grid size-9 place-items-center rounded-full text-label-3 transition-colors active:bg-fill active:text-danger"
                      onClick={async () => {
                        if (await confirm({ title: 'Supprimer cette mesure ?', confirmLabel: 'Supprimer', danger: true })) {
                          await deleteBodyEntry(e.id)
                        }
                      }}
                    >
                      <Trash2 size={17} aria-hidden />
                    </button>
                  }
                />
              ))}
            </List>
          </Section>
        )}
      </div>
    </>
  )
}

function describe(e: BodyEntry): string {
  return MEASURES.flatMap((m) => {
    const v = e[m.key]
    return v === undefined ? [] : [m.key === 'weightKg' ? fmt(m.unit)(v) : `${m.label.replace('Tour de ', '')} ${fmt(m.unit)(v)}`]
  }).join(' · ')
}

/** Formulaire de saisie : date du jour par défaut, mensurations repliées. */
function BodyForm() {
  const [date, setDate] = useState(() => toISODate(new Date()))
  const [values, setValues] = useState<Record<MeasureKey, string>>({ weightKg: '', armCm: '', chestCm: '', waistCm: '' })
  const [saved, setSaved] = useState(false)

  const parsed = Object.fromEntries(
    MEASURES.map((m) => [m.key, parseDecimal(values[m.key]) ?? undefined]),
  ) as Record<MeasureKey, number | undefined>
  const hasValue = MEASURES.some((m) => (parsed[m.key] ?? 0) > 0)

  const submit = async () => {
    const entry: BodyInput = { date }
    for (const m of MEASURES) {
      const v = parsed[m.key]
      if (v !== undefined && v > 0) entry[m.key] = v
    }
    await saveBodyEntry(entry)
    setValues({ weightKg: '', armCm: '', chestCm: '', waistCm: '' })
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const field = (key: MeasureKey, text: string, unit: string, big = false) => (
    <div className={big ? '' : 'min-w-0'}>
      <label className={label} htmlFor={`body-${key}`}>
        {text} ({unit})
      </label>
      <input
        id={`body-${key}`}
        className={`${input} tabular font-rounded ${big ? 'h-14 text-title-2' : 'text-headline'}`}
        inputMode="decimal"
        placeholder="—"
        value={values[key]}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
    </div>
  )

  return (
    <form
      className={`${card} flex flex-col gap-4`}
      onSubmit={(e) => {
        e.preventDefault()
        if (hasValue) void submit()
      }}
    >
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        {field('weightKg', 'Poids', 'kg', true)}
        <div>
          <label className={label} htmlFor="body-date">
            Date
          </label>
          <input id="body-date" type="date" className={`${input} h-14`} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <details className="group">
        {/* Résumé sans le triangle du navigateur : un chevron qui pivote à l'ouverture */}
        <summary className="flex cursor-pointer list-none items-center gap-1 text-subhead font-semibold text-accent [&::-webkit-details-marker]:hidden">
          <ChevronRight size={16} strokeWidth={2.6} className="transition-transform duration-200 group-open:rotate-90" aria-hidden />
          Mensurations (facultatif)
        </summary>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {field('armCm', 'Bras', 'cm')}
          {field('chestCm', 'Poitrine', 'cm')}
          {field('waistCm', 'Taille', 'cm')}
        </div>
      </details>

      <Button type="submit" size="lg" variant={saved ? 'success' : 'primary'} block disabled={!hasValue}>
        {saved ? (
          <>
            <Check size={18} strokeWidth={2.8} aria-hidden /> Enregistré
          </>
        ) : (
          'Enregistrer'
        )}
      </Button>
      <p className="-mt-2 text-center text-footnote text-label-2">Une seule mesure par jour : une nouvelle saisie remplace celle du même jour.</p>
    </form>
  )
}
