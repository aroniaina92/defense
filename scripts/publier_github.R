# =====================================================================
#  Version publique de la présentation pour GitHub Pages (dossier docs/)
#  - SANS le discours ni les points clés (notes de l'orateur)
#  - les boutons « Notes orateur » et « Guide de l'orateur » sont masqués
#  La version de output/ (sur votre ordinateur) garde toutes les notes.
#
#  Utilisation, après source("render_soutenance.R") :
#     source("scripts/publier_github.R")
#  puis, dans le Terminal :
#     git add docs
#     git commit -m "Mise à jour de la présentation en ligne"
#     git push
# =====================================================================

retirer_notes <- function(html) {
  repeat {
    debut <- regexpr('<div class="notes">', html, fixed = TRUE, useBytes = TRUE)
    if (debut < 0) break
    # trouver la balise </div> qui ferme ce bloc (en comptant les <div imbriqués)
    n      <- nchar(html, type = "bytes")
    reste  <- substring(html, debut, n)
    ouv    <- gregexpr("<div[ >]", reste, useBytes = TRUE)[[1]]
    ferm   <- gregexpr("</div>", reste, fixed = TRUE, useBytes = TRUE)[[1]]
    marques <- sort(c(setNames(ouv, rep("o", length(ouv))),
                      setNames(ferm, rep("f", length(ferm)))))
    niveau <- 0
    for (k in seq_along(marques)) {
      niveau <- niveau + if (names(marques)[k] == "o") 1 else -1
      if (niveau == 0) { fin <- marques[k] + 5; break }
    }
    html <- paste0(substr(html, 1, debut - 1),
                   substring(html, debut + fin, n))
  }
  html
}

# masque les boutons et désactive les touches N (notes) et G (guide)
ajout <- paste0(
  '<style>#b-notes,#b-guide,#notes,#b-timer,#clock,#b-pres{display:none!important}</style>',
  '<script>if(location.hash==="#presenter")location.replace(location.pathname);',
  'document.addEventListener("keydown",function(e){',
  'if(["n","N","g","G","t","T","s","S","b","B"].indexOf(e.key)>=0){e.stopImmediatePropagation();e.preventDefault();}},true);</script>'
)

# aide (touche ?) : retirer les raccourcis désactivés (motifs en ASCII)
aide <- c(
  '<div><kbd>N</kbd>notes orateur[^\n]*?</div>' = '',
  '<div><kbd>T</kbd>chrono[^<]*' = '<div>',
  '<div><kbd>G</kbd>guide de l[^\n]*?</div>' = ''
)

publier <- function(source, cible) {
  html <- paste(readLines(source, encoding = "UTF-8", warn = FALSE), collapse = "\n")
  Encoding(html) <- "bytes"   # positions en octets : évite les décalages dus aux accents
  avant <- lengths(regmatches(html, gregexpr('<div class="notes">', html, fixed = TRUE, useBytes = TRUE)))
  html <- retirer_notes(html)
  html <- sub("</head>", paste0(ajout, "</head>"), html, fixed = TRUE, useBytes = TRUE)
  for (a in names(aide)) html <- gsub(a, aide[[a]], html, perl = TRUE, useBytes = TRUE)
  writeLines(html, cible, useBytes = TRUE)
  message(cible, " : ", avant, " blocs de notes retirés")
}

dir.create("docs", showWarnings = FALSE)
publier("output/soutenance.html",        "docs/index.html")
publier("output/soutenance_annexe.html", "docs/annexe.html")
file.create("docs/.nojekyll")
message("Version publique prête dans docs/ (sans notes de l'orateur).")
