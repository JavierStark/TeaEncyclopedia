"""Stamp index.html's CSS and JS links with a content hash (?v=...).

The site sits behind a CDN that lets browsers keep CSS and JS for hours, so an
unchanged URL can show an old design after a deploy. Run this before every
commit that changes css/ or js/:  python tools/stamp.py
"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
index = root / "index.html"
html = index.read_text(encoding="utf-8")

def stamp(m):
    attr, path = m.group(1), m.group(2)
    digest = hashlib.sha1((root / path).read_bytes()).hexdigest()[:10]
    return f'{attr}="{path}?v={digest}"'

new = re.sub(r'(href|src)="((?:css|js)/[^"?]+)(?:\?v=[^"]*)?"', stamp, html)
if new != html:
    index.write_text(new, encoding="utf-8", newline="\n")
print("\n".join(re.findall(r'(?:css|js)/[^"]+\?v=[^"]+', new)))
