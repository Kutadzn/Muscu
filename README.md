# Muscu

Application perso de musculation, en trois sections qu'on choisit en haut de l'écran :

- **Muscu** : carnet d'entraînement. Séances enregistrées et relancées en un tap, chrono de repos avec notification, calculateur de disques, échauffement, records en direct, analyse du volume par muscle, progression par exercice, fiches d'exercices, exports CSV et JSON.
- **Santé** : suivi nutritionnel et bilan de santé. Cible calorique et macros qui s'ajustent à ton vrai métabolisme d'après tes pesées, menu du jour, repas, poids et photos, plan de la semaine, liste de courses, guide. L'onglet *Santé* ajoute des indicateurs calculés depuis ton profil et tes mensurations : IMC et poids de forme (OMS), tour de taille et rapports taille/hauteur et taille/hanches, masse grasse (mesurée, US Navy ou Deurenberg), indice de masse maigre (FFMI), métabolisme de base et dépense totale, zones de fréquence cardiaque (Tanaka), besoin en eau.
- **Étirements** : séances d'étirement chronométrées. Exercices, durée, répétitions, côtés, son et vibration, suivi de régularité.

Thème clair, sombre ou automatique (réglable dans les réglages de Muscu et d'Étirements), couleurs par groupe musculaire reprises de l'ancien Muscu. Les polices sont embarquées dans l'app : aucune requête vers un service externe.

C'est une application web (PWA) installable, qui marche hors ligne, sans compte et sans serveur : tout reste sur le téléphone (IndexedDB et localStorage).

## Lancer le projet

Node 20 ou plus récent.

```bash
npm install
npm run dev        # http://localhost:5177
npm test           # tests unitaires (Vitest), des trois sections
npx tsc -b         # vérification des types
npm run build      # build + service worker
```

Le port 5177 est fixe et voulu : un service worker s'enregistre pour une origine, pas pour un projet. Sur le port 5173 par défaut, plusieurs apps Vite installées en PWA se marchent dessus.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/shell/Root.tsx` | La coque : sélecteur de section en haut, section affichée dessous |
| `src/` (le reste) | Section **Muscu** |
| `src/apps/nutrition/` | Section **Santé** (ex-Nutrition), alias `@nutrition/…` |
| `src/apps/etirements/` | Section **Étirements**, alias `@etirements/…` |

- **Une section montée à la fois.** Chacune garde son routeur par hash, ses données et sa barre d'onglets. En changeant de section, la coque range le hash de l'URL et remet celui de la section suivante : on revient à l'écran qu'on avait quitté.
- **Données séparées.** Bases IndexedDB `gymtrack` et `macrotrack`, état des étirements dans le localStorage (`stretchtrack`). Les noms d'origine sont gardés : les sauvegardes et fichiers de séances des apps d'origine s'importent tels quels.
- **Styles de Santé confinés.** La section a sa propre config Tailwind (`tailwind.nutrition.config.ts`) et sa feuille (`src/apps/nutrition/index.css`), préfixées par la classe `app-nutrition` que la coque pose sur `<html>`. Rien ne déborde sur les deux autres sections.
- **Types de Santé à part** (`tsconfig.nutrition.json`), avec les options de compilation d'origine ; ses dépendances aux anciennes versions passent par des alias npm (`zustand4`, `date-fns3`).
- **HashRouter**, pas BrowserRouter : en PWA installée sur iOS, changer de chemin fait croire au système qu'on quitte l'app et ouvre un mini-navigateur Safari.

## Avertissement

Les repères affichés (volume, 1RM estimé, cibles caloriques, macros, IMC, masse grasse et autres indicateurs de santé) sont des ordres de grandeur, pas un avis médical, nutritionnel ni un encadrement sportif. En cas de douleur, de blessure ou de question de santé, consulte un professionnel.

## Crédits et licence

Muscu reprend le code de trois applications d'Antoine ([@antwnlifts](https://instagram.com/antwnlifts)), publiées sous licence GNU AGPL-3.0 :

- [GymTrack](https://github.com/antoinenicls/gymtrack) → section Muscu
- [MacroTrack](https://github.com/antoinenicls/macrotrack) → section Santé
- [StretchTrack](https://github.com/antoinenicls/stretchtrack) → section Étirements

Muscu est donc lui aussi sous [GNU AGPL-3.0](./LICENSE). Si tu publies ou héberges une version, tu dois en partager le code source sous la même licence, en gardant ces crédits.

© 2026 Antoine (GymTrack, MacroTrack, StretchTrack), adaptations pour Muscu.

## Compte et sauvegarde en ligne (facultatif)

Sans configuration, l'app reste 100 % locale. Pour la rendre privée et synchronisée entre appareils :

1. Créer un projet sur [supabase.com](https://supabase.com).
2. *SQL Editor* : coller et exécuter `supabase/schema.sql`.
3. *Authentication > Users > Add user* : créer son compte (e-mail + mot de passe, « Auto confirm »).
4. *Authentication > Sign In / Providers* : désactiver « Allow new users to sign up ». Plus personne d'autre ne peut créer de compte.
5. Copier `.env.example` en `.env.local` et y mettre l'URL du projet et la clé `anon public` (*Project Settings > API*). Mettre les deux mêmes variables dans Vercel (*Settings > Environment Variables*).

Chaque section (Muscu, Santé, Étirements) est envoyée après chaque modification et reprise à l'ouverture sur les autres appareils. Restent sur l'appareil : les records (recalculés), la séance en cours et les photos de progression. Les 20 versions précédentes de chaque section sont gardées dans `snapshot_history`.
