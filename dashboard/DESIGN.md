# Muscu · Tableau de bord : design

Verre liquide posé devant un jardin à l'heure dorée. Le jardin vit au fond,
flou et lent ; tout ce qui se lit est sur des lames de verre nettes.
Produit et contraintes : voir [PRODUCT.md](PRODUCT.md).

Mode : **Operate**. On l'ouvre tous les jours, vite fait, sur ordinateur.
L'ambiance vient du fond et de la matière ; les chiffres restent nets,
alignés, faciles à trouver.

## Le monde

- **Jardin** (`src/components/Garden.tsx`). Trois toiles canvas à demi-résolution,
  floutées en CSS : loin 26 px, milieu 10 px, près 1,2 px. Les fleurs dérivent à
  24 images/s. L'animation s'arrête quand l'onglet est caché et avec
  `prefers-reduced-motion`.
  - Clair : heure dorée (`--sky-1…5`, de l'or au vert).
  - Sombre : heure bleue.
- **Trame** : des points de 4 px en `mix-blend-mode: overlay` devant le jardin, comme la
  référence. Plus un voile de lumière en haut à gauche.
- **Verre** (`.glass`) :
  - flou 30 px, saturation 175 %, rayon 28 px ;
  - liseré intérieur clair et ombre douce décalée ;
  - un reflet (`::after`) suit le pointeur via `--mx/--my`, posés en CSSOM (compatible CSP).
  - `.glass-strong` : plus opaque, pour les bulles d'aide et la barre d'enregistrement.
  - Sans `backdrop-filter`, un fond opaque prend le relais.

## Couleurs (triplets RGB, `src/styles/tokens.css`)

| Rôle | Clair | Sombre | Usage |
|---|---|---|---|
| `ink` | 30 35 24 | 240 242 236 | texte principal |
| `ink-2` | 58 64 50 | 206 210 202 | texte secondaire, libellés |
| `ink-3` | 72 80 62 | 168 174 166 | unités, axes, discret |
| `muscu` | #2F6FEB | 106 160 255 | marques muscu (barres, courbes, pastilles) |
| `sante` | #E5484D | 255 116 120 | marques santé (poids, calories, macros) |
| `muscu-ink` / `sante-ink` | 26 76 184 / 178 34 40 | = marque | **texte** coloré (lisible sur verre clair) |
| `up` | 21 122 58 | 92 220 140 | évolution favorable (avec flèche) |
| `pr` | 122 61 0 | 246 178 64 | badges « PR » |

Règles :
- Le texte ne prend jamais la couleur d'une série. Pour un texte coloré, utiliser les `*-ink`.
- Le bleu signifie la muscu et le rose la santé, partout et sans exception.
- Une couleur seule ne porte jamais un état : toujours une flèche, une icône ou un libellé avec.

## Typographie

- Titres et chiffres : **Bricolage Grotesque Variable**, gras, interlettrage serré (−0,03 à −0,04 em).
  - Titre de page : 68 px, terminé par un point (« Progression. »).
  - Chiffres clés : 46 px (bandeau d'Accueil), 42 px (Nutrition), 24–30 px dans les panneaux.
- Texte : **Geist Variable**.
  - Accroche : 18 px.
  - Corps et tableaux : 14–15 px.
  - Libellés : 12–13 px.
- Tous les chiffres en `.num` (chiffres tabulaires).
- Pas de surtitre (eyebrow) au-dessus des titres.

## Composants

- `Sidebar` : rail de verre fixe de 236 px. Navigation en pilules ; la page active est la pilule pleine.
- `PageHeader` : grand titre, accroche écrite à partir des données, pastille à droite.
- `Panel` : section de verre, titre de 20 px, aparté à droite.
- `KpiBand` : une seule lame découpée en 4 colonnes par des filets.
- `Segmented` : choix exclusif en pilules (période, mesure).
- `.pill`, `.pill-primary`, `.field` : boutons et champs de verre.
- Listes à gauche (Progression, Historique, Programmes) :
  - colonne de verre de 300 px ;
  - l'élément actif est plus opaque, avec un liseré ;
  - recherche en tête.

## Graphiques (règles de la compétence dataviz)

- **Une seule échelle par graphique.** Poids et calories sont toujours sur deux graphiques séparés.
- Barres de 24 px au plus, sommet arrondi à 4 px, posées sur la base.
- Lignes de 2 px. Les points ont un anneau de 2 px couleur `--ring`.
- Une cible s'affiche en filet pointillé, avec un libellé.
- Survol partout : une bulle `.glass-strong` avec la valeur exacte et la date.
- Une seule teinte par série. L'élément courant est plein, les autres à 45 %.
- Les états vides sont toujours écrits en toutes lettres, jamais un graphique vide.

## Mouvement

Lent et ambiant : le jardin dérive et le reflet du verre suit le pointeur.
Les transitions d'interface durent 200 ms, sur la couleur seulement.
Tout s'arrête avec `prefers-reduced-motion`.

## Accessibilité

- Contraste AA vérifié par `impeccable detect` sur les cinq pages, en clair.
- Focus visible : contour bleu de 2 px.
- Les titres suivent l'ordre h1 → h2 → h3.
- Les messages d'erreur ont `role="alert"`.
