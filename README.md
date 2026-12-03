# Présentation de thèse · Baie de Ranobe (projet R)

Présentation de 15 minutes (13 diapositives) pour le comité de thèse, entièrement générée
depuis **`presentation.Rmd`**. Le texte, le discours, les figures et les tableaux se modifient
dans le projet, puis on relance le rendu.

## Démarrage rapide

1. Ouvrir `These_Ranobe_presentation.Rproj` dans RStudio.
2. Ouvrir `presentation.Rmd` et cliquer sur **Knit**, ou exécuter `source("render.R")`.
3. Résultats dans `output/` :
   - `presentation.html` : présentation interactive autonome (un seul fichier, fonctionne hors ligne) ;
   - `presentation_diapositives.pdf` : diapositives 16:9 (avec `render.R` et le paquet pagedown) ;
   - `guide_orateur.pdf` : discours complet et points clés par diapositive, format A4.

Paquets : `rmarkdown`, `knitr`, `htmltools` (installés automatiquement par `render.R`).
Pour les PDF : `install.packages("pagedown")` et Google Chrome ou Microsoft Edge.

## Où modifier quoi

| Je veux modifier…                     | Où                                                                  |
|---------------------------------------|---------------------------------------------------------------------|
| Le texte d'une diapositive            | `presentation.Rmd`, dans le bloc `:::::: {.slide ...}` concerné     |
| Le discours lu à l'oral               | `presentation.Rmd`, bloc `::: speech` de la diapositive             |
| Les points clés (version maîtrisée)   | `presentation.Rmd`, bloc `::: bullets` (liste à puces)              |
| La durée cible d'une diapositive      | attribut `data-sec="75"` (en secondes) de la diapositive            |
| Une figure                            | remplacer le PNG dans `figures/manuscrit/` (même nom) ou le `src=`  |
| Une photo ou un logo                  | `figures/photos/`, `figures/logos/`                                 |
| Les valeurs d'un tableau              | `data/tableau_3_2.csv`, `data/tableau_4_2.csv`                      |
| Couleurs, polices, mise en page       | `assets/deck.css` (variables en haut du fichier)                    |
| Navigation, notes, chrono (rarement)  | `assets/deck.js`                                                    |

Règles de syntaxe :

- Une diapositive = un bloc `:::::: {.slide data-title="…" data-sec="…"}` … `::::::`.
  Pour ajouter une diapositive, copier un bloc existant. La numérotation, la barre de
  progression, le chrono et le guide s'adaptent automatiquement.
- `{.rise .d2}` = apparition animée (d1 à d5 = délai). `.frag` = élément révélé au clic
  (diapositives 3 et 10).
- Ne rien écrire entre deux diapositives (sauf des blocs R sans sortie).

## Figures et tableaux : provenance

Toutes les figures affichées sont les **figures originales du manuscrit**, sans modification.
`figures/manuscrit/sources_figures.csv` donne, pour chaque fichier, la page du PDF et la
légende originale. Les fichiers pleine résolution sont dans `figures/manuscrit/original/`.

- `scripts/extract_figures.py` régénère exactement ces fichiers depuis le PDF de la thèse :
  `python3 scripts/extract_figures.py These_Falinirina.pdf figures/manuscrit/original/`
  (prérequis : poppler-utils et `pip install pillow`). Après extraction, les copies allégées
  utilisées par les diapositives (1 600 px de large maximum) se font avec n'importe quel
  logiciel d'image, ou en copiant directement les fichiers pleine résolution.
- Les **tableaux 3.2 et 4.2** sont générés en R à partir des CSV de `data/`, dont les
  valeurs sont recopiées à l'identique du manuscrit (en texte, pour garder le format exact).
  Pour afficher plutôt les images du manuscrit : `params = list(tableaux = "image")` dans
  `render.R`, ou `tableaux: "image"` dans l'en-tête YAML du Rmd.

### Remplacer une figure par une figure produite dans R

Si vous préférez générer une figure à partir de vos données (par ex. la Figure 3.9), placez
votre code dans un bloc R à l'endroit de la balise `<img>` :

````markdown
::: {.fig .rise .d3}
```{r fig-3-9, fig.width = 8, fig.height = 5, dpi = 200}
peche <- read.csv("data/votre_fichier.csv")
ggplot2::ggplot(peche, ggplot2::aes(reorder(village, -pct), pct)) +
  ggplot2::geom_col(fill = "#4a7ba7") +
  ggplot2::labs(x = "Villages", y = "Percentage of Fishers & Gleaners")
```

[[Figure 3.9 · Chapitre 3]{.src} Légende…]{.figcaption}
:::
````

Utilisez de préférence le même script R que pour le manuscrit, afin que la figure de la
présentation et celle de la thèse restent identiques.

## Pendant la présentation

| Touche            | Action                                                |
|-------------------|-------------------------------------------------------|
| → / Espace        | suivant (révèle les éléments pas à pas)               |
| ←                 | précédent                                             |
| N                 | notes de l'orateur (discours ou points clés : B)      |
| T                 | démarrer / arrêter le chrono                          |
| O                 | vue d'ensemble des diapositives                       |
| G                 | guide de l'orateur (imprimable)                       |
| F                 | plein écran                                           |
| P                 | imprimer / PDF (fichier ouvert directement dans le navigateur) |
| clic sur figure   | agrandir ; Échap pour fermer                          |

## Structure

```
These_Ranobe_presentation/
├── These_Ranobe_presentation.Rproj
├── presentation.Rmd          ← texte, discours, figures, tableaux
├── render.R                  ← HTML + PDF
├── data/                     ← tableaux 3.2 et 4.2 (CSV)
├── figures/
│   ├── manuscrit/            ← figures et tableaux du manuscrit (+ original/, sources_figures.csv)
│   ├── photos/  logos/
├── assets/
│   ├── template.html         ← gabarit pandoc (cadre de la présentation)
│   ├── deck.css  deck.js     ← style et interactions
│   └── fonts/                ← polices (licence SIL OFL)
├── scripts/extract_figures.py
└── output/                   ← fichiers produits
```
