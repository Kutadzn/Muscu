# Design system — Muscu

Direction : **une app iOS 26 de sport, sobre et précise.** Le contenu vit sur des surfaces
opaques et calmes (listes groupées façon Réglages / Forme d'Apple) ; le **Liquid Glass** est
réservé à la couche flottante qui passe au-dessus du contenu : barre d'onglets, boutons
de l'en-tête, minuteur, bannière de record, panneaux. Les chiffres (poids, reps, chrono) sont
la voix de l'app : grands, arrondis, à chasse fixe.

Mode Impeccable : **Operate** — l'outil disparaît derrière la tâche. Une seule couleur d'accent,
les couleurs vives réservées à l'information (groupes musculaires, validation, records).

Toutes les valeurs sont des tokens CSS dans `src/index.css` (bloc `@theme` + variables `:root`,
redéfinies pour le thème sombre). Aucun composant n'invente une valeur.

## Couleurs

| Token | Clair | Sombre | Usage |
| --- | --- | --- | --- |
| `--bg` | `#f2f2f7` | `#000000` | fond de l'app (gris groupé iOS ; noir OLED en sombre, salle peu éclairée) |
| `--surface` | `#ffffff` | `#1c1c1e` | surfaces de contenu (listes, cartes) |
| `--surface-2` | `#f2f2f7` | `#2c2c2e` | surface secondaire, imbriquée |
| `--fill` | `rgb(120 120 128 / .12)` | `rgb(120 120 128 / .24)` | remplissage des contrôles (−/+, champs, puces) |
| `--separator` | `rgb(60 60 67 / .18)` | `rgb(84 84 88 / .6)` | filets entre lignes (0,5 px) |
| `--label` | `#000000` | `#ffffff` | texte principal |
| `--label-2` | `rgb(60 60 67 / .6)` | `rgb(235 235 245 / .6)` | texte secondaire |
| `--label-3` | `rgb(60 60 67 / .3)` | `rgb(235 235 245 / .3)` | texte tertiaire, désactivé |
| `accent` | `#007aff` | `#0a84ff` | actions principales, sélection, liens |
| `success` | `#34c759` | `#30d158` | série validée |
| `gold` | `#ff9500` | `#ff9f0a` | records |
| `danger` | `#ff3b30` | `#ff453a` | destructif |

Groupes musculaires : une couleur pleine chacun (tuile carrée + abréviation, jamais la couleur seule).

## Typographie

Police système d'Apple (SF Pro) via `-apple-system`, repli `system-ui`/Roboto/Segoe ; chiffres
en **SF Pro Rounded** (`ui-rounded`) à chasse fixe. Échelle iOS, en `rem` (respecte la taille de
texte choisie par l'utilisateur), interlettrage négatif sur les grands titres :

| Token | Taille / interligne | Graisse | Usage |
| --- | --- | --- | --- |
| `text-large-title` | 34 / 41 | 700, −0,022em | titre de page (se replie au défilement) |
| `text-title-1` | 28 / 34 | 700 | chiffres clés |
| `text-title-2` | 22 / 28 | 700 | titres de section importants |
| `text-title-3` | 20 / 25 | 600 | titre de carte d'exercice |
| `text-headline` | 17 / 22 | 600 | ligne de liste, bouton |
| `text-body` | 17 / 22 | 400 | texte courant |
| `text-subhead` | 15 / 20 | 400 | détails |
| `text-footnote` | 13 / 18 | 400 | en-têtes de section, notes |
| `text-caption` | 12 / 16 | 500 | libellés d'axes, colonnes |

## Espacements et formes

Grille de 4 px. Marge d'écran 16 px. Entre sections 32 px. Lignes de liste ≥ 52 px, cibles tactiles
≥ 44 px. Rayons : surfaces 22 px, contrôles 12 px, boutons en capsule, tuiles 10 px.

## Surfaces

| Classe | Rôle | Matière |
| --- | --- | --- |
| `surface` | contenu (listes, cartes, graphiques) | opaque ; translucide seulement si un fond d'écran perso est actif |
| `fill` | contrôle dans une surface | remplissage gris translucide, sans flou |
| `glass-thin` | puces et badges posés sur le fond | voile léger + flou |
| `glass-strong` | panneaux du bas, dialogues, infobulles | verre épais (flou 30 px, 72 %) + réfraction |
| `glass-floating` | barre d'onglets, boutons d'en-tête, minuteur, bannière | Liquid Glass clair : flou léger + réfraction des bords + reflets |
| `tinted` | bouton principal | couleur pleine + arêtes lumineuses |

Règles : jamais un verre clair sur un autre verre ; ombres douces décalées, jamais de halo
coloré ; `prefers-reduced-transparency` → surfaces pleines ; pas de `backdrop-filter` → repli opaque.

## Mouvement

Courbes : `--ease-out: cubic-bezier(.23,1,.32,1)` (apparitions), `--ease-in-out: cubic-bezier(.77,0,.175,1)`
(déplacements), `--ease-drawer: cubic-bezier(.32,.72,0,1)` (panneaux). Appui : `scale(.97)` en 120 ms.
Changement de page : fondu + 8 px en 220 ms. Panneaux : 420 ms à l'ouverture, 240 ms à la fermeture,
glisser pour fermer. Barre d'onglets : ressort, se replie au défilement. Haptique (Android) sur
validation de série et record. `prefers-reduced-motion` : fondus seulement.
