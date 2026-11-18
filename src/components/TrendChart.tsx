import { TrendingDown, TrendingUp } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDateLong, formatDateShort } from '../domain/format'
import { card } from './ui/styles'

export interface TrendPoint {
  /** Timestamp (ms) */
  date: number
  value: number
}

interface TrendChartProps {
  title: string
  data: readonly TrendPoint[]
  color: string
  /** Mise en forme d'une valeur (axe, infobulle, dernier point). */
  format: (value: number) => string
}

/**
 * Courbe d'une seule mesure dans le temps (une série = pas de légende, le titre la nomme).
 * Règles suivies : un seul axe Y, trait de 2 px, points visibles, grille discrète,
 * infobulle au survol / au toucher, textes en gris neutre (jamais dans la couleur de la série).
 */
export function TrendChart({ title, data, color, format }: TrendChartProps) {
  const last = data.at(-1)
  const first = data[0]
  const delta = last && first && data.length > 1 ? last.value - first.value : null

  return (
    <section className={card}>
      <header className="mb-3">
        <h3 className="text-footnote text-label-2">{title}</h3>
        {last && (
          <p className="tabular mt-0.5 flex items-baseline gap-2">
            <span className="font-rounded text-title-1">{format(last.value)}</span>
            {delta !== null && delta !== 0 && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-footnote font-semibold ${
                  delta > 0 ? 'bg-success/12 text-success' : 'fill text-label-2'
                }`}
              >
                {delta > 0 ? <TrendingUp size={13} strokeWidth={2.6} aria-hidden /> : <TrendingDown size={13} strokeWidth={2.6} aria-hidden />}
                {format(Math.abs(delta))}
                <span className="sr-only">{delta > 0 ? 'de plus qu’au début' : 'de moins qu’au début'}</span>
              </span>
            )}
          </p>
        )}
      </header>

      {data.length < 2 ? (
        <p className="py-8 text-center text-subhead text-label-2">Il faut au moins deux séances pour tracer une courbe.</p>
      ) : (
        // `text-label-3` + fill="currentColor" : axes lisibles en thème clair comme sombre
        <div className="h-52 text-label-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={[...data]} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.2} vertical={false} />
              <XAxis
                dataKey="date"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={formatDateShort}
                tick={{ fill: 'currentColor', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={['auto', 'auto']}
                allowDecimals={false}
                tickCount={4}
                tickFormatter={(v: number) => format(v).replace(/\s?(kg|reps|s)$/u, '')}
                tick={{ fill: 'currentColor', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip
                cursor={{ stroke: 'currentColor', strokeOpacity: 0.4 }}
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as TrendPoint | undefined
                  if (!active || !point) return null
                  return (
                    <div className="glass-strong rounded-xl px-3 py-2">
                      <p className="text-footnote opacity-70">{formatDateLong(point.date)}</p>
                      <p className="tabular font-bold">{format(point.value)}</p>
                    </div>
                  )
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                dot={{ r: 4, fill: color, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: color, stroke: 'var(--color-white)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
