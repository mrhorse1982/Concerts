"""Rebuild data.js, the per-gig pages and cache-busting from concerts.json.
Run: python3 build.py"""
import json, re, unicodedata, glob, hashlib, os

def slug(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

rows = json.load(open("concerts.json"))
for g in rows:
    head = g["event"] if g.get("festival") else (g["bands"][0] if g["bands"] else g.get("event") or "gig")
    g["id"] = g["date"] + "-" + slug(head)
ids = [g["id"] for g in rows]
assert len(ids) == len(set(ids)), "duplicate gig ids"
json.dump(rows, open("concerts.json", "w"), ensure_ascii=False, indent=1)
sets = json.load(open("setlists.json")) if os.path.exists("setlists.json") else {}
unknown = set(sets) - set(ids)
assert not unknown, f"setlists.json has unknown gig ids: {unknown}"
out = [dict(g, sets=sets[g["id"]]) if g["id"] in sets else g for g in rows]
# photos: drop image files into photos/<gig id>/ and rebuild
IMG = (".jpg", ".jpeg", ".png", ".webp", ".gif")
for g in out:
    d = os.path.join("photos", g["id"])
    if os.path.isdir(d):
        pics = sorted(f for f in os.listdir(d) if f.lower().endswith(IMG))
        if pics:
            g["photos"] = [f"photos/{g['id']}/{f}" for f in pics]
            cf = os.path.join(d, "captions.json")
            if os.path.exists(cf):
                cap = json.load(open(cf))
                g["pcap"] = [cap.get(f, "") for f in pics]
# tickets: tickets/<gig id>.jpg (redacted images only)
for g in out:
    for ext in (".jpg", ".png", ".webp"):
        if os.path.exists(f"tickets/{g['id']}{ext}"):
            g["ticket"] = f"tickets/{g['id']}{ext}"
open("data.js", "w").write("window.GIGS=" + json.dumps(out, ensure_ascii=False, indent=0) + ";\n")

ver = hashlib.md5(b"".join(open(f, "rb").read() for f in ["data.js", "app.js", "style.css"])).hexdigest()[:8]
def bust(h):
    h = re.sub(r'href="((?:\.\./)?)style\.css(\?v=\w+)?"', lambda m: f'href="{m.group(1)}style.css?v={ver}"', h)
    h = re.sub(r'src="((?:\.\./)?)(data|app)\.js(\?v=\w+)?"', lambda m: f'src="{m.group(1)}{m.group(2)}.js?v={ver}"', h)
    return h

BASE = "https://mrhorse1982.github.io/Concerts/"
DESC = {
    "index.html": "Every gig I've been to since 2003, and what's coming up next.",
    "gigs.html": "Every gig I've been to, newest first, with setlists and support acts.",
    "festivals.html": "The festivals I've been to and the acts I saw at each.",
    "upcoming.html": "The gigs I've got booked next.",
    "acts.html": "Every act I've seen live, and how many times.",
    "venues.html": "Every venue I've been to, grouped by town and city.",
    "songs.html": "Every song I've heard played live.",
    "map.html": "A map of every town and city I've been to a gig in.",
    "stats.html": "Most seen acts, gigs per year, top venues and towns.",
    "year.html": "My gigs, year by year.",
    "band.html": "Every time I've seen an act live.",
    "tickets.html": "The gig tickets I've kept.",
    "404.html": "Every gig I've been to since 2003.",
}
def meta(h, desc, url):
    h = re.sub(r"<!--og-->.*?<!--/og-->", "", h, flags=re.S)
    t = re.search(r"<title>(.*?)</title>", h).group(1)
    e = lambda s: s.replace("&", "&amp;").replace('"', "&quot;")
    tags = (f'<!--og--><meta name="description" content="{e(desc)}">'
            f'<meta property="og:type" content="website"><meta property="og:site_name" content="Carl\'s Gigs">'
            f'<meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}og.png">'
            f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
            f'<meta name="twitter:card" content="summary_large_image"><!--/og-->')
    return h.replace("</head>", tags + "\n</head>", 1)
def nice(d):
    import datetime
    return datetime.date.fromisoformat(d).strftime("%a %-d %b %Y")

tpl = open("gig.html").read()
os.makedirs("gig", exist_ok=True)
for f in glob.glob("gig/*.html"): os.remove(f)
for g in rows:
    title = (g["event"] if g.get("festival") else (g["bands"][0] if g["bands"] else g.get("event"))) 
    h = tpl.replace('data-page="gig"', f'data-page="gig" data-id="{g["id"]}"')
    h = re.sub(r"<title>.*?</title>", f"<title>{title} · {nice(g['date'])} · Carl's Gigs</title>", h)
    h = h.replace("<h1></h1>", f"<h1>{title}</h1>")
    h = re.sub(r'(href|src)="(?!https?:|#|/|\.\./)([^"]+)"', r'\1="../\2"', h)
    h = h.replace('href="../"', 'href="../../"')
    acts = [a for a in g["bands"] if a != title]
    desc = (f"{title}" + (f" with {', '.join(acts[:6])}" + (" and more" if len(acts) > 6 else "") if acts else "")
            + f" · {g['venue']}, {g['city'].split(',')[0]} · {nice(g['date'])}")
    h = meta(h, desc, f"{BASE}gig/{g['id']}.html")
    open(f"gig/{g['id']}.html", "w").write(bust(h).replace('<body', '<body data-root="../"', 1))
# old gig addresses that moved: old id -> new id
MOVED = {"2023-07-20-bluedot-festival-2023": "2023-07-21-bluedot-festival-2023",
         "2024-08-02-world-club-dome-island-edition-malta": "2024-08-03-world-club-dome-island-edition-malta"}
for o, n in MOVED.items():
    open(f"gig/{o}.html", "w").write(f'<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Moved</title><link rel="canonical" href="{n}.html"><meta http-equiv="refresh" content="0; url={n}.html"></head><body><p><a href="{n}.html">This gig has moved. Tap here.</a></p><script>location.replace("{n}.html"+location.search+location.hash)</script></body></html>')
for f in glob.glob("*.html"):
    src = open(f).read()
    src = meta(src, DESC.get(f, DESC["index.html"]), BASE + ("" if f == "index.html" else f))
    open(f, "w").write(bust(src))
print(len(rows), "gig pages, version", ver)
