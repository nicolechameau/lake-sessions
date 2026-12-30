"""Récupère le dernier relevé Weatherline (Helvellyn) et le traduit en français.
Lancé par GitHub Actions ; écrit bulletin.json. Bibliothèque standard seulement."""
import html, json, re, sys, urllib.parse, urllib.request
from datetime import datetime, timezone

PAGE = "https://lakedistrict.gov.uk/explore/plan-your-visit/lake-district-weather/weatherline/"
UA = {"User-Agent": "lake-sessions-bulletin/1.0"}

# Vocabulaire de montagne que la traduction automatique rate : remplacé avant traduction.
GLOSSAIRE = [
    (r"\bfreez(?:e|ing)[- ](?:line|level)\b", "zero degree isotherm"),
    (r"\bthe (?:high |surrounding )?fells\b", "the mountains"),
    (r"\bfells?\b", "mountain"),
    (r"\bmicro-?spikes\b", "crampons for hiking shoes"),
    (r"\bwint(?:e)?ry showers\b", "snow showers"),
    (r"\bhead-?torch\b", "headlamp"),
    (r"\bgroup shelter\b", "survival shelter"),
    (r"\bcloud ?base\b", "cloud ceiling"),
]

CONDITIONS = {"high winds": "Vent fort", "poor visibility": "Mauvaise visibilité", "snow": "Neige", "ice": "Glace",
              "rain": "Pluie", "good visibility": "Bonne visibilité", "low cloud": "Nuages bas"}

def lire(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read().decode("utf-8")

def texte(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()

def morceaux(t, n=430):
    """Phrases regroupées par blocs de n caractères au plus (limite du service : 500)."""
    out = [""]
    for p in re.split(r"(?<=[.!?])\s+", t):
        while len(p) > n:
            i = p.rfind(" ", 0, n)
            out.append(p[:i]); p = p[i + 1:]
        if len(out[-1]) + len(p) + 1 > n:
            out.append("")
        out[-1] = (out[-1] + " " + p).strip()
    return [m for m in out if m]

def traduire(t):
    for a, b in GLOSSAIRE:
        t = re.sub(a, b, t, flags=re.I)
    fr = []
    for m in morceaux(t):
        q = urllib.parse.urlencode({"q": m, "langpair": "en|fr"})
        d = json.loads(lire("https://api.mymemory.translated.net/get?" + q))
        if str(d.get("responseStatus")) != "200":
            raise RuntimeError(d.get("responseDetails"))
        fr.append(html.unescape(d["responseData"]["translatedText"]))
    return " ".join(fr)

def extraire(page):
    i = page.index("f-weatherline-summary__title")
    s = page[i:page.index("</section>", i)]
    date, heure, lieu = [texte(x) for x in re.findall(r'meta-item">.*?<span>(.*?)</span>', s, re.S)][:3]
    j, m, a = date.split("-")
    corps = re.search(r'c-wysiwyg">(.*?)</div>', s, re.S)
    mesures = dict((texte(k), texte(v)) for k, v in re.findall(
        r'metric-label">(.*?)</div>.*?metric-number">(.*?)</span>', s, re.S))
    return {"date": f"{a}-{m}-{j}", "heure": heure, "lieu": lieu,
            "conditions": [texte(x) for x in re.findall(r'conditions__label">(.*?)</div>', s, re.S)],
            "en": texte(corps.group(1)) if corps else "", "mesures": mesures}

def photo(page):
    """Photo la plus récente du carnet « Weather history », ou None."""
    vues = []
    for bloc in page.split('f-weather-history__item">')[1:]:
        u = re.search(r'href="(https://lakedistrict\.gov\.uk/[^"]+\.(?:jpe?g|png|webp))"', bloc, re.I)
        d = re.search(r"icon-calendar.*?<span>(\d\d)-(\d\d)-(\d{4})</span>", bloc, re.S)
        if not u or not d:
            continue
        h = re.search(r"icon-clock.*?<span>(\d\d:\d\d)</span>", bloc, re.S)
        c = re.search(r'item-caption">(.*?)</p>', bloc, re.S)
        vues.append({"url": html.unescape(u.group(1)), "date": "-".join(d.groups()[::-1]),
                     "heure": h.group(1) if h else "", "en": texte(c.group(1)) if c else ""})
    return max(vues, key=lambda v: (v["date"], v["heure"])) if vues else None

def main(sortie):
    try:
        ancien = json.load(open(sortie, encoding="utf-8"))
    except (OSError, ValueError):
        ancien = {}
    page = lire(PAGE)
    b = extraire(page)
    if not b["en"] and not b["mesures"]:
        sys.exit("Bulletin vide : la page Weatherline a peut-être changé.")
    b["source"] = PAGE
    b["fr"] = ancien.get("fr") if ancien.get("en") == b["en"] else None
    if not b["fr"] and b["en"]:
        try:
            b["fr"] = traduire(b["en"])
        except Exception as e:  # l'app affiche l'anglais en attendant le prochain passage
            print("Traduction indisponible :", e)
    try:  # la photo est un plus : son absence ne bloque pas le bulletin
        p, avant = photo(page), ancien.get("photo") or {}
        if p:
            p["fr"] = avant.get("fr") if avant.get("en") == p["en"] else None
            b["photo"] = p
            if not p["fr"] and p["en"]:
                p["fr"] = traduire(p["en"])
    except Exception as e:
        print("Photo :", e)
    b["conditions_fr"] = []
    for c in b["conditions"]:
        try:
            b["conditions_fr"].append(CONDITIONS.get(c.lower()) or traduire(c))
        except Exception:
            b["conditions_fr"].append(c)
    b["verifie"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    json.dump(b, open(sortie, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(b["date"], b["heure"], "traduit" if b["fr"] else "anglais seul")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "bulletin.json")
