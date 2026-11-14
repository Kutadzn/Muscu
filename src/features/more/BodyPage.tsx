import { Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { TrendChart } from '../../components/TrendChart'
import { Button } from '../../components/ui/Button'
import { useConfirm } from '../../components/ui/confirmContext'
import { PageHeader } from '../../components/ui/PageHeader'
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
      <div className="flex flex-col gap-4 px-4 pb-6">
        <BodyForm />

        {available.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {available.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMeasure(m.key)}
                className={`h-9 shrink-0 rounded-full px-4 text-sm font-bold ${
                  m.key === measure ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-white dark:bg-zinc-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        <TrendChart title={current.label} data={data} color={current.color} format={fmt(current.unit)} />

        {entries && entries.length > 0 && (
          <section className={card}>
            <h3 className="mb-1 font-black">Mesures</h3>
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {[...entries].reverse().map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className="w-16 shrink-0 text-sm text-zinc-500">{formatDateShort(parseISODate(e.date).getTime())}</span>
                  <span className="tabular flex-1 text-sm">{describe(e)}</span>
                  <button
                    type="button"
                    aria-label="Supprimer la mesure"
                    className="grid size-9 place-items-center rounded-full text-zinc-400 active:bg-zinc-100 dark:active:bg-zinc-800"
                    onClick={async () => {
                      if (await confirm({ title: 'Supprimer cette mesure ?', confirmLabel: 'Supprimer', danger: true })) {
                        await deleteBodyEntry(e.id)
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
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
        className={`${input} tabular ${big ? 'h-16 text-3xl font-black' : ''}`}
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
          <input id="body-date" type="date" className={`${input} h-16`} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <details>
        <summary className="cursor-pointer text-sm font-bold text-accent">Mensurations (optionnel)</summary>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {field('armCm', 'Bras', 'cm')}
          {field('chestCm', 'Poitrine', 'cm')}
          {field('waistCm', 'Taille', 'cm')}
        </div>
      </details>

      <Button type="submit" size="lg" variant={saved ? 'success' : 'primary'} block disabled={!hasValue}>
        {saved ? 'Enregistré ✓' : 'Enregistrer'}
      </Button>
      <p className="-mt-2 text-center text-xs text-zinc-400">Une seule mesure par jour : une nouvelle saisie remplace celle du même jour.</p>
    </form>
  )
}
