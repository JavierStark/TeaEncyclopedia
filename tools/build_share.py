"""Build the shared-tea link pages (t/<id>.html) and their preview images (share/<id>.png).

A shared link points to t/<id>: a tiny page with Open Graph tags, so WhatsApp, social media and chat apps
show the tea's tag as the preview, and that sends people on to the tea in the app (#/tea/<id>). The images
are drawn by js/share.js, the same code that draws the tag shared from the page, inside a headless browser.
Visitors never download them: only link-preview crawlers do, one image per shared link.

Run after changing teas, the tag's design or js/share.js:
    python tools/build_share.py [--base https://javiertorralbo.dev/TeaEncyclopedia/]
Needs Pillow and Playwright for Python (pip install pillow playwright) and Chrome, or `playwright install chromium`.
"""
import argparse, base64, functools, hashlib, html, http.server, io, pathlib, socketserver, sys, threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://javiertorralbo.dev/TeaEncyclopedia/"
COLOURS = 48  # the tag is flat colour, so a palette PNG keeps it sharp at about 20 KB (a JPEG is 4x larger)

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Tea Encyclopedia</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Tea Encyclopedia">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta property="og:image:secure_url" content="{img}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{img}">
<meta name="theme-color" content="#f3ecdc">
<link rel="icon" type="image/png" sizes="32x32" href="../icons/favicon-32.png">
<script>location.replace("../#/tea/{id}");</script>
</head>
<body style="margin:0;padding:40px 20px;background:#f3ecdc;color:#2a2118;font:17px/1.5 Georgia,serif;text-align:center">
<p><a href="../#/tea/{id}" style="color:#7a2a1d">{title}: how to brew it on Tea Encyclopedia</a></p>
</body>
</html>
"""

RENDER = """async (list) => {
  const out = [];
  for (const t of list) {
    const cv = await window.TeaShare.render(t.data, "og");
    out.push(cv.toDataURL("image/png").split(",")[1]);
  }
  return out;
}"""


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def small_png(data):
    from PIL import Image
    im = Image.open(io.BytesIO(data)).convert("RGB")
    out = io.BytesIO()
    im.quantize(COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out, "PNG", optimize=True)
    return out.getvalue()


def write_if_changed(path, data):
    if path.exists() and path.read_bytes() == data:
        return False
    path.write_bytes(data)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=BASE, help="public address of the site, ending in /")
    args = ap.parse_args()
    base = args.base.rstrip("/") + "/"

    from playwright.sync_api import sync_playwright
    httpd = serve()
    port = httpd.server_address[1]
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel="chrome")
        except Exception:
            browser = p.chromium.launch()
        page = browser.new_page(service_workers="block")
        page.goto(f"http://127.0.0.1:{port}/index.html#/teas")
        page.wait_for_function("window.TeaApp && window.TeaShare")
        teas = page.evaluate("window.TeaApp.shareList()")
        images = []
        for i in range(0, len(teas), 40):
            images += page.evaluate(RENDER, teas[i:i + 40])
            print(f"\r{len(images)}/{len(teas)} images", end="", file=sys.stderr)
        print(file=sys.stderr)
        browser.close()
    httpd.shutdown()

    tdir, sdir = ROOT / "t", ROOT / "share"
    tdir.mkdir(exist_ok=True)
    sdir.mkdir(exist_ok=True)
    changed = 0
    for t, b64 in zip(teas, images):
        img = small_png(base64.b64decode(b64))
        changed += write_if_changed(sdir / f"{t['id']}.png", img)
        v = hashlib.sha1(img).hexdigest()[:10]  # a new address when the image changes, so previews refresh
        desc = f"{t['line']} · {t['kind']}" + (f" · Caffeine: {t['caf'].lower()}" if t["caf"] else "") + \
            ". Leaf, water and steeping time, with the tea's origin and sources."
        page_html = PAGE.format(
            id=html.escape(t["id"]), title=html.escape(t["name"]), desc=html.escape(desc),
            url=f"{base}t/{t['id']}", img=f"{base}share/{t['id']}.png?v={v}",
            alt=html.escape(f"Brewing tag for {t['name']}: {t['line']}"))
        changed += write_if_changed(tdir / f"{t['id']}.html", page_html.encode("utf-8"))
    # teas no longer listed lose their pages
    keep = {t["id"] for t in teas}
    removed = 0
    for d, ext in ((tdir, ".html"), (sdir, ".png")):
        for f in d.glob(f"*{ext}"):
            if f.stem not in keep:
                f.unlink()
                removed += 1
    size = sum(f.stat().st_size for f in sdir.glob("*.png"))
    print(f"{len(teas)} teas: {changed} files written, {removed} removed; images {size / 1e6:.1f} MB "
          f"(about {size / max(1, len(teas)) / 1e3:.0f} KB each)")


if __name__ == "__main__":
    main()
