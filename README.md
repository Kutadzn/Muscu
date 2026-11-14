# 💪 Muscu — carnet de séances

Application web perso pour noter ses séances de musculation depuis son téléphone, à la salle.
Tout fonctionne **hors connexion** et les données restent **dans le navigateur du téléphone**,
sans serveur ni compte.

- **Séance** : séance libre ou depuis un programme, séries pré-remplies, validation d'un tap,
  « Dernière fois : 3×10 à 40 kg », minuteur de repos, note, résumé de fin de séance (durée, volume, records).
- **Programmes** : séances types avec exercices réordonnables et objectifs (ex. 4 × 8-10).
- **Progrès** : courbes du poids max, du 1RM estimé (Epley) et du volume, avec les records par exercice.
- **Historique** : toutes les séances, à consulter, modifier ou supprimer.
- **Plus** : poids de corps et mensurations, calendrier et série de semaines, bibliothèque
  d'exercices, sauvegarde JSON (export / import) et réglages du minuteur.

---

## 🚀 Lancer le projet

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

Ouvre ensuite http://localhost:5173. Pour simuler un téléphone sur l'ordinateur, ouvre les outils
de développement du navigateur (F12) et active le mode appareil mobile (Ctrl+Maj+M).

### Tester sur ton téléphone pendant le développement

Le téléphone et l'ordinateur doivent être sur le même Wi-Fi :

```bash
npm run dev -- --host
```

Vite affiche une adresse « Network » du type `http://192.168.1.20:5173` : ouvre-la sur le téléphone.
> En http (hors localhost), le mode hors connexion et l'installation ne sont pas disponibles :
> le navigateur les réserve au https. Pour les tester, déploie l'app (voir plus bas).

### Autres commandes

| Commande | Rôle |
|---|---|
| `npm test` | lance les tests Vitest (calculs : 1RM, records, volume, série de semaines…) |
| `npm run test:watch` | relance les tests à chaque modification |
| `npm run typecheck` | vérifie les types TypeScript |
| `npm run lint` | analyse le code (oxlint) |
| `npm run build` | construit la version de production dans `dist/` |
| `npm run preview` | sert le contenu de `dist/` pour le tester en local |

---

## 📱 Installer l'app sur ton téléphone

Une fois l'app déployée en https (voir ci-dessous) :

- **Android (Chrome)** : ouvre l'adresse, menu ⋮ → **« Installer l'application »**
  (ou « Ajouter à l'écran d'accueil »).
- **iPhone (Safari)** : ouvre l'adresse, bouton **Partager** → **« Sur l'écran d'accueil »**.

L'app s'ouvre alors en plein écran, comme une app native, et fonctionne sans réseau
(un « service worker » garde tous ses fichiers en cache après la première visite).
Les mises à jour que tu déploies sont récupérées automatiquement au lancement suivant.

### ⚠️ Sauvegarde

Les données sont stockées dans le navigateur (IndexedDB). Elles disparaissent si tu effaces les
données du navigateur, désinstalles l'app ou changes de téléphone. Exporte régulièrement un fichier
JSON depuis **Plus → Sauvegarde** (un rappel s'affiche si le dernier export date de plus de 7 jours).
Sur iPhone, l'export ouvre le menu Partager : enregistre le fichier dans « Fichiers », Drive, ou envoie-le par mail.

> Les données de l'app installée et celles de l'onglet Safari sont séparées sur iPhone :
> utilise toujours l'app installée.

---

## 🌍 Déployer gratuitement

Le build utilise des chemins relatifs (`base: './'`) et un routage par `#` : le même build marche
sur Vercel comme sur GitHub Pages, sans configuration particulière.

Commence par publier le code sur GitHub (un dépôt **privé** convient pour Vercel) :

```bash
git remote add origin https://github.com/<ton-pseudo>/muscu.git
```

```bash
git push -u origin main
```

### Option A — Vercel (le plus simple)

1. Crée un compte sur [vercel.com](https://vercel.com) avec ton compte GitHub.
2. **Add New → Project**, choisis le dépôt `muscu`.
3. Vercel détecte Vite tout seul (commande `npm run build`, dossier `dist`). Clique sur **Deploy**.
4. Ton app est en ligne sur `https://muscu-xxx.vercel.app`, et chaque `git push` la redéploie.

### Option B — GitHub Pages

Le dépôt contient déjà le workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
(il lance les tests, construit et publie).

1. Sur GitHub : **Settings → Pages → Source : GitHub Actions**.
2. Fais un `git push` sur `main` (ou lance le workflow à la main dans l'onglet **Actions**).
3. L'app est en ligne sur `https://<ton-pseudo>.github.io/muscu/`.

> GitHub Pages nécessite un dépôt **public** avec un compte gratuit.

---

## 🧱 Architecture

```
src/
  domain/            Cœur métier : aucune dépendance à React ni à la base
    types.ts           Types (Exercise, Program, Session, SetEntry…)
    calc/              Fonctions pures testées : 1RM, volume, records, série de semaines,
                       « dernière fois », pré-remplissage, calendrier, courbes
    sessionOps.ts      Opérations immuables sur une séance (ajouter une série, valider…)
    backup.ts          Format et validation du fichier de sauvegarde
    format.ts          Nombres, durées et dates en français
  data/              Couche d'accès aux données : le SEUL endroit qui parle à Dexie
    db.ts              Schéma IndexedDB + exercices de base au premier lancement
    *Repo.ts           Lecture / écriture par entité, sauvegarde
  hooks/             Hooks React (lectures « en direct » avec useLiveQuery…)
  components/        Composants réutilisables (boutons, stepper, panneau du bas, graphique…)
  features/          Un dossier par écran / fonctionnalité
```

Quelques choix à connaître :

- **Liquid Glass** (inspiré du matériau d'Apple, iOS 26) :
  - un remplissage presque transparent + `backdrop-filter`, et des arêtes lumineuses faites
    d'ombres `inset` de 1 px (classes `glass`, `glass-strong`, `glass-inset`, `glass-tint` dans `src/index.css`) ;
  - la **réfraction des bords** sur les éléments flottants (barre d'onglets, bouton retour, minuteur) :
    le composant `<LiquidGlass>` calcule une carte de déplacement à la taille de l'élément
    (`src/components/liquid/displacementMap.ts`, testé) et l'applique au fond avec un filtre SVG
    `feDisplacementMap` via `backdrop-filter: url(#…)`. Cette partie ne fonctionne que sur les
    navigateurs Chromium (Chrome, Edge, Samsung Internet) ; **Safari et Firefox gardent le verre
    flouté sans réfraction** (le reste du design est identique).
  - la même réfraction est posée **automatiquement sur toutes les cartes et panneaux**
    (`autoRefraction.ts` : un MutationObserver repère les `.glass`, calcule leur carte en
    demi-résolution et la branche via la variable CSS `--lg-refraction`) ;
  - les cartes sont **quasi transparentes** (remplissage de 2 à 6 %, flou de 1,5 px) : on voit
    à travers. Un **fond d'écran perso** (Plus → Sauvegarde & réglages) donne quelque chose à voir
    derrière ; la photo est réduite (1600 px, JPEG) et stockée dans IndexedDB. Avec une photo, un
    voile léger et une ombre douce autour du texte gardent la lecture confortable.
  - La couleur est réservée à l'information : une tuile par groupe musculaire (« Pe », « Do »…)
    et un seul vert sauge pour l'accent. Ni dégradés décoratifs ni emojis.
- **Barre d'onglets façon iOS 26** (`TabBar.tsx`) : une capsule de verre et une « goutte » sous
  l'onglet actif. Appuie et fais glisser le doigt : la goutte suit (ressort physique), s'étire
  avec la vitesse, passe au-dessus des icônes pour les déformer comme une loupe, puis se pose
  sur l'onglet le plus proche.
- **La séance en cours est en base** (`status: 'active'`), enregistrée à chaque tap : elle survit à
  un rechargement ou à la fermeture de l'app.
- **Les records ne sont jamais stockés** : ils sont recalculés à partir de l'historique
  (`recordsBySession`). Modifier ou supprimer une ancienne séance les garde donc toujours justes.
  Pour qu'un record soit « battu », il faut un record précédent : la toute première séance
  d'un exercice ne déclenche pas de badge.
- **Séries d'échauffement** : touche le numéro d'une série pour la marquer « É ». Elle est alors
  exclue du volume, des records et de la « dernière fois ».
- **Exercices au poids du corps** : le champ « poids » sert au lest (0 = sans lest), et la
  progression suit les reps. Pour un exercice **chronométré** (gainage), le champ « reps » contient des secondes.
- **Haltères** : note le poids d'**un** haltère (celui écrit dessus).
- Le **1RM estimé** utilise la formule d'Epley, `poids × (1 + reps / 30)`, seulement jusqu'à 12 reps.
- La semaine commence le **lundi** pour la série de semaines d'affilée.
- Un exercice déjà utilisé n'est jamais supprimé, il est **archivé** (restaurable dans Plus → Exercices).

Pour faire évoluer le schéma de la base, ajoute une `db.version(2).stores({...})` dans `src/data/db.ts`
sans modifier la version 1 : Dexie migre les données existantes tout seul.

Les icônes PNG sont générées à partir de `public/favicon.svg` :

```bash
npx pwa-assets-generator
```
