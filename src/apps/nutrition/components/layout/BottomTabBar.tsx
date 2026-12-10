import { Home, UtensilsCrossed, LineChart, User, HeartPulse } from 'lucide-react';
import { Dock, LiquidTabBar } from '../../../../shell/LiquidTabBar';

const tabs = [
  { to: '/', label: 'Accueil', Icon: Home },
  { to: '/log', label: 'Repas', Icon: UtensilsCrossed },
  { to: '/weight', label: 'Poids', Icon: LineChart },
  { to: '/sante', label: 'Santé', Icon: HeartPulse },
  { to: '/plan', label: 'Plan', Icon: User },
];

/**
 * Barre d'onglets : la capsule flottante en Liquid Glass commune aux deux
 * sections (src/shell/LiquidTabBar.tsx), posée par-dessus le contenu.
 */
export function BottomTabBar() {
  return (
    <Dock>
      {/* Seul ecran hors onglets : le Guide, ouvert depuis le Plan. */}
      <LiquidTabBar tabs={tabs} fallback={4} />
    </Dock>
  );
}
