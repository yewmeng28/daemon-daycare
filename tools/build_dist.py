"""Build a single self-contained HTML file (all art inlined as data URIs).

Run: python3 -I tools/build_dist.py   ->  dist/daemon-daycare.html
(Regenerate assets first if you changed art:  ui.py, daycare.py, animate.py, build_prototype.py)
"""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
proto = ROOT / "prototype"
html = (proto / "index.html").read_text()

assets = {}
for f in sorted((ROOT / "assets").rglob("*.png")):
    rel = "../assets/" + f.relative_to(ROOT / "assets").as_posix()
    assets[rel] = "data:image/png;base64," + base64.b64encode(f.read_bytes()).decode()

# static references (CSS url(...) and plain <img src>)
def sub(m):
    return assets.get(m.group(0), m.group(0))
html = re.sub(r"\.\./assets/[A-Za-z0-9_/.\-]+\.png", sub, html)

# dynamic references go through A(); ship only the assets the game actually uses
used = {k: v for k, v in assets.items() if "/concepts/" not in k and "contact_sheet" not in k}
data_js = (proto / "data.js").read_text()
html = html.replace('<script src="data.js"></script>',
                    "<script>window.ASSETS = " + json.dumps(used) + ";</script>\n<script>" + data_js + "</script>")
out = ROOT / "dist"
out.mkdir(exist_ok=True)
(out / "daemon-daycare.html").write_text(html)
(out / "index.html").write_text(html)        # GitHub Pages entry point
(out / ".nojekyll").write_text("")
print(f"wrote dist/daemon-daycare.html ({len(html) / 1024:.0f} KiB, {len(used)} assets inlined)")
