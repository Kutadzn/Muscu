import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';
import { ToastHost } from '@nutrition/components/ui';

interface Props {
  children: ReactNode;
}

/**
 * Shell d'application, calqué sur GymTrack.
 *
 * La page ne défile plus : seul <main> défile, entre une bande haute opaque et la barre
 * d'onglets posée dans le flux. Résultat : plus de rebond de toute la page (sensation
 * d'app native et non de site), et la barre d'onglets ne flotte plus par-dessus le
 * contenu.
 *
 * Bande haute opaque, contre le flou d'iOS 26 : une app installée reçoit un flou dégradé
 * sur le haut de la page (« Liquid Glass ») qui brouillait les titres. WebKit ne le
 * retire que s'il trouve, au bord haut, un élément fixe pleine largeur à fond OPAQUE.
 * Pas de `pointer-events: none` : WebKit la trouve par un test de toucher.
 */
export function AppShell({ children }: Props) {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // Changement d'onglet : on repart du haut (la fenêtre ne défile plus, c'est <main>).
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  // Hauteur et bord haut opaque : fournis par la coque Muscu (src/shell/Root.tsx).
  return (
    <div
      className="relative mx-auto flex h-full w-full max-w-md flex-col bg-bg"
    >
      <main ref={mainRef} className="scroll-area flex-1 min-h-0" style={{ overflowX: 'clip', paddingBottom: 'var(--dock-h, 0px)' }}>
        {children}
      </main>
      <BottomTabBar />
      <ToastHost />
    </div>
  );
}
