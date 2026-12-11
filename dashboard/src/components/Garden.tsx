import { useEffect, useRef, type CSSProperties } from 'react';
import { usePrefs } from '~/prefs';
import { paintLayer, sceneById, skyGradient } from '~/scenes/scenes';
import { cx } from '~/lib';

/**
 * Le fond d'ecran choisi dans les Reglages, peint en trois plans de
 * profondeur. Le plan lointain est tres flou, le proche presque net : c'est la
 * profondeur de champ d'un objectif, pas un flou de decoration.
 *
 * Chaque plan est un <canvas> a demi-resolution (il est flou de toute facon)
 * floute en CSS, ce qui marche partout, Safari compris. Les elements derivent
 * lentement ; rien ne bouge si l'animation est coupee ou si le systeme demande
 * moins d'animations. La texture, si elle est activee, se pose par-dessus.
 */
export function Garden() {
  const { prefs, dark, photo } = usePrefs();
  const usePhoto = prefs.wallpaper === 'photo' && !!photo;
  const scene = sceneById(prefs.wallpaper);
  const palette = dark ? scene.night : scene.day;
  const refs = {
    far: useRef<HTMLCanvasElement>(null),
    mid: useRef<HTMLCanvasElement>(null),
    near: useRef<HTMLCanvasElement>(null),
  };

  useEffect(() => {
    const SCALE = 0.5;
    const canvases = (['far', 'mid', 'near'] as const).map((k) => [k, refs[k].current] as const);
    if (usePhoto) return;
    const still = !prefs.motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;

    const size = () => {
      for (const [, c] of canvases) {
        if (!c) continue;
        c.width = Math.ceil(window.innerWidth * SCALE);
        c.height = Math.ceil(window.innerHeight * SCALE);
      }
    };

    const paint = (t: number) => {
      for (const [layer, c] of canvases) {
        const ctx = c?.getContext('2d');
        if (!c || !ctx) continue;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        paintLayer(ctx, scene, layer, c.width / SCALE, c.height / SCALE, t, palette);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    };

    // 24 images/s suffisent pour une derive aussi lente, et l'onglet cache ne peint rien.
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 24 || document.hidden) return;
      last = now;
      paint(now / 1000);
    };

    size();
    paint(performance.now() / 1000);
    const onResize = () => {
      size();
      paint(last / 1000);
    };
    window.addEventListener('resize', onResize);
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, palette, prefs.motion, usePhoto]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-[background] duration-700 print:hidden"
      style={
        {
          background: skyGradient(palette),
          // Lus par les plans du decor et par la texture (tokens.css).
          '--blur-k': prefs.blur / 50,
          '--tex-alpha': prefs.textureOpacity / 100,
        } as CSSProperties
      }
    >
      {usePhoto ? (
        <>
          <div
            className={cx('absolute bg-cover bg-center', prefs.blur > 0 ? '-inset-16' : 'inset-0')}
            style={{ backgroundImage: `url("${photo}")`, filter: prefs.blur > 0 ? `blur(${(prefs.blur / 100) * 36}px)` : undefined }}
          />
          {/* Un voile, pour que le texte pose directement sur la photo reste lisible. */}
          <div className={cx('absolute inset-0', dark ? 'bg-black/40' : 'bg-white/15')} />
        </>
      ) : (
        <>
          <canvas ref={refs.far} className="garden-layer garden-far" />
          <canvas ref={refs.mid} className="garden-layer garden-mid" />
          <canvas ref={refs.near} className="garden-layer garden-near" />
          <div
            className="garden-light"
            style={{
              background: dark
                ? `radial-gradient(50% 40% at 80% 8%, ${palette.light}, transparent 70%)`
                : `linear-gradient(105deg, ${palette.light} 0%, transparent 60%)`,
            }}
          />
        </>
      )}
      {prefs.textureOn && <div className={cx('garden-screen', `tex-${prefs.texture}`)} />}
    </div>
  );
}
