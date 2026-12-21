#!/usr/bin/env python3
"""
Audio du discours de soutenance avec Google Gemini TTS.

Lit output/discours_soutenance.txt (un bloc par diapositive), génère un fichier
WAV par diapositive, puis un fichier complet.

Aucun paquet à installer : le script n'utilise que Python 3.
Clé API (https://aistudio.google.com/apikey), dans le terminal :
    export GEMINI_API_KEY="votre_clé"
Lancement, depuis le dossier du projet :
    python3 scripts/audio_gemini.py                 # voix Orus (masculine)
    python3 scripts/audio_gemini.py --voix Orus     # autre voix
    python3 scripts/audio_gemini.py --voix Charon Orus Iapetus Schedar --diapos 4   # comparer
    python3 scripts/audio_gemini.py --diapos 4 13   # seulement les diapos 4 et 13

Résultats : output/audio/gemini_<voix>/diapo_NN.wav et discours_complet.wav
(+ discours_complet.mp3 si ffmpeg est installé). Une diapo déjà générée
n'est pas refaite : supprimez son fichier pour la régénérer.
"""
import argparse, base64, json, os, re, sys, time, wave, shutil, subprocess
import urllib.request, urllib.error

MODELE = "gemini-3.8-flash-tts"
STYLE = (
    "Soutenance de thèse de doctorat, devant un jury universitaire, en français standard "
    "de France (accent neutre, pas d'accent régional ni étranger). Le candidat est un jeune "
    "chercheur sérieux et sûr de lui : voix posée, grave et assurée, débit modéré et régulier "
    "(environ 130 mots par minute), articulation nette. Ton sobre et factuel, comme un exposé "
    "scientifique : aucune emphase théâtrale, pas d'enthousiasme commercial, pas de ton de "
    "conteur ni de lecture de livre audio. Intonation descendante en fin de phrase, courtes "
    "pauses aux virgules, pause plus marquée entre les phrases. Les chiffres et les sigles "
    "sont prononcés lentement et distinctement."
)


def pour_audio(t):
    """Remplace les symboles que les voix lisent mal (le texte ne change pas)."""
    t = re.sub(r"(\d)[   ]*%", r"\1 pour cent", t)
    t = re.sub(r"(\d+)–(\d+)", r"\1 à \2", t)
    t = re.sub(r"(\w)–(\w)", r"\1-\2", t)
    return t.replace("FAO/OMS", "FAO et OMS")


def lire_diapos(chemin):
    s = open(chemin, encoding="utf-8").read()
    blocs = re.split(r"(?m)^=== Diapo (\d+) · (.*?) \(\d+ mots\) ===\s*$", s)
    out = []
    for i in range(1, len(blocs), 3):
        texte = pour_audio(blocs[i + 2].strip())
        if out and texte == out[-1][2]:   # même discours que la diapo précédente
            continue
        out.append((int(blocs[i]), blocs[i + 1], texte))
    return out


def ecrire_wav(chemin, data):
    if data[:4] == b"RIFF":            # le modèle renvoie déjà un WAV
        open(chemin, "wb").write(data)
        return
    with wave.open(chemin, "wb") as w:  # sinon : PCM 16 bits, 24 kHz, mono
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(data)


class ErreurDefinitive(Exception):
    pass


def synthese(cle, texte, voix, modele, style=STYLE):
    """Appel direct à l'API REST v1beta (sans passer par le paquet google-genai)."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modele}:generateContent"
    corps = {
        "contents": [{"role": "user", "parts": [{"text": texte, "speech_metadata": {"style": style}}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "responseFormat": {"audio": {"mimeType": "AUDIO_WAV", "sampleRate": 24000}},
            "speechConfig": {"voiceConfig": {"voice": voix}},
        },
    }
    req = urllib.request.Request(url, data=json.dumps(corps).encode("utf-8"), method="POST",
                                 headers={"Content-Type": "application/json", "x-goog-api-key": cle})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            rep = json.load(r)
    except urllib.error.HTTPError as e:
        msg = e.read().decode("utf-8", "replace")[:800]
        if e.code in (400, 401, 403, 404):
            raise ErreurDefinitive(f"{e.code} : {msg}")
        if e.code == 429 and "per day" in msg:
            m = re.search(r"retry in (\d+)h(\d+)m", msg)
            quand = f" Réessayez dans environ {m.group(1)} h {m.group(2)} min." if m else ""
            raise ErreurDefinitive("quota gratuit du jour atteint (10 requêtes par jour)."
                                   + quand + " Les diapos déjà faites sont conservées.")
        raise RuntimeError(f"{e.code} : {msg}")
    part = rep["candidates"][0]["content"]["parts"][0]
    donnees = part.get("inlineData") or part.get("inline_data")
    return base64.b64decode(donnees["data"])


def assembler(fichiers, sortie, pause_s=1.2):
    params, trames = None, []
    for f in fichiers:
        with wave.open(f, "rb") as w:
            params = params or w.getparams()
            trames.append(w.readframes(w.getnframes()))
    silence = b"\x00" * int(params.framerate * pause_s) * params.sampwidth * params.nchannels
    with wave.open(sortie, "wb") as w:
        w.setparams(params)
        w.writeframes(silence.join(trames))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voix", nargs="+", default=["Orus"],
                    help="une ou plusieurs voix, ex. --voix Charon Orus Iapetus")
    ap.add_argument("--style", default=STYLE, help="consigne de ton (remplace celle du script)")
    ap.add_argument("--modele", default=MODELE)
    ap.add_argument("--diapos", nargs="*", type=int)
    a = ap.parse_args()
    cle = os.environ.get("GEMINI_API_KEY")
    if not cle:
        sys.exit("Définissez d'abord GEMINI_API_KEY (voir l'en-tête du script).")

    diapos = lire_diapos("output/discours_soutenance.txt")
    for voix in a.voix:
        dossier = f"output/audio/gemini_{voix.lower()}"
        os.makedirs(dossier, exist_ok=True)
        fichiers = []
        for n, titre, texte in diapos:
            f = f"{dossier}/diapo_{n:02d}.wav"
            fichiers.append(f)
            if (a.diapos and n not in a.diapos) or os.path.exists(f):
                continue
            for essai in range(4):
                try:
                    print(f"Diapo {n:02d} · {titre} …", flush=True)
                    ecrire_wav(f, synthese(cle, texte, voix, a.modele, a.style))
                    break
                except ErreurDefinitive as e:
                    sys.exit(f"  erreur : {e}")
                except Exception as e:
                    print(f"  erreur : {e}\n  nouvel essai dans {20 * (essai + 1)} s")
                    time.sleep(20 * (essai + 1))
            else:
                print(f"  diapo {n:02d} non générée")
        prets = [f for f in fichiers if os.path.exists(f)]
        if a.diapos:
            for n in a.diapos:
                f = f"{dossier}/diapo_{n:02d}.wav"
                print(("Prêt : " if os.path.exists(f) else "Absent : ") + f)
            if len(prets) < len(fichiers):
                continue
        if len(prets) == len(fichiers):
            complet = f"{dossier}/discours_complet.wav"
            assembler(prets, complet)
            print("Fichier complet :", complet)
            if shutil.which("ffmpeg"):
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", complet,
                                "-b:a", "128k", complet[:-4] + ".mp3"])
                print("MP3 :", complet[:-4] + ".mp3")
        else:
            print(f"{len(fichiers) - len(prets)} diapo(s) manquante(s) : relancez le script.")


if __name__ == "__main__":
    main()
