# =====================================================================
#  Rendu de la présentation : HTML autonome + 2 PDF
#  Ouvrir le projet (These_Ranobe_presentation.Rproj) puis : source("render.R")
#  Le bouton « Knit » de RStudio produit aussi le HTML (sans les PDF).
# =====================================================================

# Paquets nécessaires : rmarkdown, knitr, htmltools (+ pagedown pour les PDF)
pkgs <- c("rmarkdown", "knitr", "htmltools")
manquants <- pkgs[!vapply(pkgs, requireNamespace, logical(1), quietly = TRUE)]
if (length(manquants)) install.packages(manquants)

# 1. HTML autonome (images, polices, styles et scripts intégrés dans un seul fichier)
#    params = list(tableaux = "image") pour afficher les tableaux comme images du manuscrit
rmarkdown::render("presentation.Rmd",
                  output_file = "presentation.html",
                  output_dir  = "output",
                  params      = list(tableaux = "csv"),
                  quiet       = TRUE)
message("HTML : output/presentation.html")

# 2. PDF (diapositives 16:9 et guide de l'orateur A4)
#    Nécessite le paquet pagedown et Google Chrome ou Microsoft Edge installé.
if (requireNamespace("pagedown", quietly = TRUE)) {
  html <- normalizePath("output/presentation.html", winslash = "/")
  url  <- paste0(if (.Platform$OS.type == "windows") "file:///" else "file://", html)
  opts <- list(printBackground = TRUE, preferCSSPageSize = TRUE)
  pagedown::chrome_print(paste0(url, "#print"),
                         output = "output/presentation_diapositives.pdf",
                         wait = 3, options = opts)
  pagedown::chrome_print(paste0(url, "#guide"),
                         output = "output/guide_orateur.pdf",
                         wait = 3, options = opts)
  message("PDF : output/presentation_diapositives.pdf et output/guide_orateur.pdf")
} else {
  message("Pour les PDF : install.packages('pagedown'), puis relancer source('render.R').\n",
          "Sinon : ouvrir output/presentation.html dans Chrome, touche P (ou Ctrl+P),\n",
          "destination « Enregistrer au format PDF », marges « Aucune », graphiques d'arrière-plan cochés.")
}
