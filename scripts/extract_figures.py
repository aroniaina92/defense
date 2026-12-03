#!/usr/bin/env python3
"""
Extrait, sans modification, les figures et tableaux du manuscrit utilisés dans la présentation.

Usage :  python3 extract_figures.py These_Falinirina.pdf sortie/
Prérequis : poppler-utils (pdfimages, pdftoppm) et Python Pillow (pip install pillow).

- Les figures sont les images raster intégrées au PDF (sorties R d'origine), extraites telles quelles
  avec `pdfimages`. Pour les figures du chapitre 3, le PDF stocke la transparence dans un masque
  séparé (smask) : il est recombiné sur fond blanc, sans autre traitement.
- Les tableaux sont du texte vectoriel : ils sont rendus à 250 dpi avec `pdftoppm`, puis recadrés
  aux coordonnées indiquées (points PDF, 1 pt = 1/72 po), relevées avec `pdftotext -bbox`.
Les numéros de page sont ceux du fichier PDF (pas la pagination imprimée).
"""
import csv, os, subprocess, sys, tempfile, glob
from PIL import Image

pdf, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
tmp = tempfile.mkdtemp()

# (fichier, page PDF, rang de l'image sur la page, rang du masque ou None, légende d'origine)
FIGURES = [
 ("fig3_1.png", 38, 0, None, "Figure 3.1: Location of coastal villages along the Bay of Ranobe, southwestern Madagascar, surveyed in 2022"),
 ("fig3_9.png", 63, 0, 1,    "Figure 3.9: Percentage of fishers and gleaners among the employed people in the 12 villages of the Bay of Ranobe in 2022"),
 ("fig4_2.png", 80, 0, None, "Figure 4.2: Vulnerability spider diagram of the major components of the LVI for the 3 village groups"),
 ("fig4_3.png", 83, 0, None, "Figure 4.3: Vulnerability triangle diagram of the contributing factors of the LVI-IPCC for the 3 village groups"),
 ("fig4_4.png", 84, 0, None, "Figure 4.4: Contributing factors and LVI-IPCC for the 3 village groups (model-estimated means and 95% of confidence intervals"),
 ("fig4_6.png", 86, 0, None, "Figure 4.6: Frequency (a) and intensity (b) of climate disturbances affecting livelihoods reported by households in four survey rounds in 2025, by village group"),
 ("fig5_3.png", 102, 0, None, "Figure 5.3: Mean dry-weight mercury concentration by food item"),
 ("fig5_5.png", 104, 0, None, "Figure 5.5: Household-level mercury exposure risk by village: distribution of long-term household hazard index (HI) values and percentage of households with HI >= 1"),
 ("fig5_6.png", 105, 0, None, "Figure 5.6: Contribution of food groups to the mean household HI in each village"),
]
# (fichier, [(page PDF, y_haut, y_bas), ...] en points PDF, x de 60 à 540 pt, légende)
TABLES = [
 ("tab3_2.png", [(63, 500, 772), (64, 92, 153)], "Tableau 3.2: Results of the mixed-effects logistic regression model (odds ratios, 95% CI)"),
 ("tab4_2.png", [(81, 326, 772), (82, 130, 357)], "Tableau 4.2: Mean sub-component values and major component scores by village group"),
 ("tab4_2_extrait_socio.png", [(81, 326, 526)], "Tableau 4.2 (extrait : en-tête et profil socio-démographique)"),
]

def page_images(p):
    d = os.path.join(tmp, f"p{p}"); os.makedirs(d, exist_ok=True)
    subprocess.run(["pdfimages", "-png", "-f", str(p), "-l", str(p), pdf, os.path.join(d, "i")], check=True)
    return sorted(glob.glob(os.path.join(d, "i-*.png")))

rows = []
for name, p, i, m, cap in FIGURES:
    files = page_images(p)
    im = Image.open(files[i]).convert("RGB")
    if m is not None:
        bg = Image.new("RGB", im.size, "white"); bg.paste(im, (0, 0), Image.open(files[m]).convert("L")); im = bg
    im.save(os.path.join(out, name)); rows.append((name, "figure", str(p), "pdfimages", cap))

D = 250 / 72
for name, parts, cap in TABLES:
    crops = []
    for p, y0, y1 in parts:
        base = os.path.join(tmp, f"r{p}")
        subprocess.run(["pdftoppm", "-r", "250", "-f", str(p), "-l", str(p), "-png", "-singlefile", pdf, base], check=True)
        crops.append(Image.open(base + ".png").crop((int(60*D), int(y0*D), int(540*D), int(y1*D))))
    W = max(c.width for c in crops); H = sum(c.height for c in crops)
    s = Image.new("RGB", (W, H), "white"); y = 0
    for c in crops: s.paste(c, (0, y)); y += c.height
    s.save(os.path.join(out, name)); rows.append((name, "tableau", "+".join(str(p) for p, _, _ in parts), "pdftoppm 250 dpi + recadrage", cap))

with open(os.path.join(out, "sources_figures.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["fichier", "type", "page_pdf", "methode", "legende_originale"]); w.writerows(rows)
print(f"{len(rows)} fichiers écrits dans {out}")
