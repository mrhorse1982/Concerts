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
open("data.js", "w").write("window.GIGS=" + json.dumps(out, ensure_ascii=False, indent=0) + ";\n")

ver = hashlib.md5(b"".join(open(f, "rb").read() for f in ["data.js", "app.js", "style.css"])).hexdigest()[:8]
def bust(h):
    h = re.sub(r'href="((?:\.\./)?)style\.css(\?v=\w+)?"', lambda m: f'href="{m.group(1)}style.css?v={ver}"', h)
    h = re.sub(r'src="((?:\.\./)?)(data|app)\.js(\?v=\w+)?"', lambda m: f'src="{m.group(1)}{m.group(2)}.js?v={ver}"', h)
    return h

tpl = open("gig.html").read()
os.makedirs("gig", exist_ok=True)
for f in glob.glob("gig/*.html"): os.remove(f)
for g in rows:
    title = (g["event"] if g.get("festival") else (g["bands"][0] if g["bands"] else g.get("event"))) 
    h = tpl.replace('data-page="gig"', f'data-page="gig" data-id="{g["id"]}"')
    h = re.sub(r"<title>.*?</title>", f"<title>{title} · {g['date']} · Carl's Gigs</title>", h)
    h = h.replace("<h1></h1>", f"<h1>{title}</h1>")
    h = re.sub(r'(href|src)="(?!https?:|#|/|\.\./)([^"]+)"', r'\1="../\2"', h)
    h = h.replace('href="../"', 'href="../../"')
    open(f"gig/{g['id']}.html", "w").write(bust(h).replace('<body', '<body data-root="../"', 1))
for f in glob.glob("*.html"):
    src = open(f).read()
    open(f, "w").write(bust(src))
print(len(rows), "gig pages, version", ver)
