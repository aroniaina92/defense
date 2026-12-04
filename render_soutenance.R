# =====================================================================
#  Rendu de la présentation de SOUTENANCE : HTML autonome + 2 PDF
#  Ouvrir le projet (These_Ranobe_presentation.Rproj) puis :
#     source("render_soutenance.R")
#  (La présentation de 15 min reste rendue par render.R / presentation.Rmd.)
# =====================================================================

pkgs <- c("rmarkdown", "knitr", "htmltools")
manquants <- pkgs[!vapply(pkgs, requireNamespace, logical(1), quietly = TRUE)]
if (length(manquants)) install.packages(manquants)

# 1. HTML autonome (un seul fichier, fonctionne hors ligne)
rmarkdown::render("soutenance.Rmd",
                  output_file = "soutenance.html",
                  output_dir  = "output",
                  quiet       = TRUE)
message("HTML : output/soutenance.html")

# 1b. Diapositives complémentaires (non présentées, en réserve pour les questions)
rmarkdown::render("soutenance_annexe.Rmd",
                  output_file = "soutenance_annexe.html",
                  output_dir  = "output",
                  quiet       = TRUE)
message("HTML : output/soutenance_annexe.html")

# 2. PDF : diapositives 16:9 et guide de l'orateur A4
#    (paquet pagedown + Google Chrome ou Microsoft Edge)
if (requireNamespace("pagedown", quietly = TRUE)) {
  html <- normalizePath("output/soutenance.html", winslash = "/")
  url  <- paste0(if (.Platform$OS.type == "windows") "file:///" else "file://", html)
  opts <- list(printBackground = TRUE, preferCSSPageSize = TRUE)
  pagedown::chrome_print(paste0(url, "#print"),
                         output = "output/soutenance_diapositives.pdf",
                         wait = 3, options = opts)
  pagedown::chrome_print(paste0(url, "#guide"),
                         output = "output/soutenance_guide_orateur.pdf",
                         wait = 3, options = opts)
  html2 <- normalizePath("output/soutenance_annexe.html", winslash = "/")
  url2  <- paste0(if (.Platform$OS.type == "windows") "file:///" else "file://", html2)
  pagedown::chrome_print(paste0(url2, "#print"),
                         output = "output/soutenance_annexe_diapositives.pdf",
                         wait = 3, options = opts)
  message("PDF : output/soutenance_diapositives.pdf et output/soutenance_guide_orateur.pdf")
} else {
  message("Pour les PDF : install.packages('pagedown'), puis relancer source('render_soutenance.R').")
}
