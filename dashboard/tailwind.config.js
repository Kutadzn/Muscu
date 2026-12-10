/** Jetons en variables CSS (src/styles/tokens.css) : un jeu par theme. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: v('ink'), 2: v('ink-2'), 3: v('ink-3') },
        muscu: v('muscu'),
        'muscu-ink': v('muscu-ink'),
        'sante-ink': v('sante-ink'),
        sante: v('sante'),
        up: v('up'),
        pr: v('pr'),
        rim: v('rim'),
        glass: v('glass'),
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Geist Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
