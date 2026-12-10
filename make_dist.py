"""Build the public site into dist/ for static hosting (Cloudflare Pages preview).
Leaves out sources, originals, the PHP backend and its config.
Run:  python build.py && python make_dist.py
Deploy: npx wrangler pages deploy dist --project-name klassic-wheels --branch main
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
if DIST.exists():
    shutil.rmtree(DIST)
DIST.mkdir()

for f in ROOT.glob("*.html"):
    shutil.copy2(f, DIST / f.name)
for name in ["robots.txt", "sitemap.xml"]:
    shutil.copy2(ROOT / name, DIST / name)
for d in ["css", "js", "vendor", "assets"]:
    shutil.copytree(ROOT / d, DIST / d, ignore=shutil.ignore_patterns("*.part", "Thumbs.db"))

# Preview host: keep it out of search results (the real domain stays the canonical one)
(DIST / "_headers").write_text("""/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=2592000
/vendor/*
  Cache-Control: public, max-age=2592000, immutable
""", encoding="utf-8")

size = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file())
count = sum(1 for p in DIST.rglob("*") if p.is_file())
print(f"dist: {count} files, {size / 1e6:.1f} MB")
