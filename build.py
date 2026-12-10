"""Assemble the static pages: _src/pages/*.html + shared partials -> *.html at the site root.
Run:  python build.py
"""
import json, pathlib, re, time

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "_src"
V = time.strftime("%Y%m%d%H%M")
part = {p.stem: p.read_text(encoding="utf-8") for p in (SRC / "partials").glob("*.html")}

for page in sorted((SRC / "pages").glob("*.html")):
    text = page.read_text(encoding="utf-8")
    m = re.match(r"<!--(\{.*?\})-->\s*", text, re.S)
    meta = json.loads(m.group(1)) if m else {}
    body = text[m.end():] if m else text
    meta.setdefault("page", page.stem)
    meta.setdefault("canonical", "" if page.stem == "index" else page.name)
    meta.setdefault("scripts", '<script type="module" src="js/main.js"></script>')
    html = part["head"] + part["header"] + body + part["footer"]
    for k, v in meta.items():
        html = html.replace("{{" + k + "}}", str(v))
    html = html.replace("{{v}}", V)
    left = re.findall(r"\{\{\w+\}\}", html)
    if left:
        raise SystemExit(f"{page.name}: unfilled {set(left)}")
    (ROOT / page.name).write_text(html, encoding="utf-8")
    print("built", page.name)
