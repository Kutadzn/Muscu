import { Section } from '../../components/ui/List'
import { Segmented } from '../../components/ui/Segmented'
import { setThemePref, useThemePref, type ThemePref } from '../../theme'

const OPTIONS: readonly { value: ThemePref; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
]

/** Choix du thème : suivre le téléphone, ou imposer clair / sombre. */
export function AppearanceSettings() {
  const pref = useThemePref()
  return (
    <Section
      title="Apparence"
      footer={pref === 'auto' ? 'Suit le réglage clair / sombre du téléphone.' : 'Ce choix ne concerne que cet appareil.'}
    >
      <div className="surface rounded-[22px] p-3">
        <Segmented label="Thème" value={pref} options={OPTIONS} onChange={setThemePref} />
      </div>
    </Section>
  )
}
