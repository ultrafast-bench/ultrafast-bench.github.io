#!/usr/bin/env python3
"""Bundle the Ultrafast-Bench project page into self-contained HTML files.

Writes two files that open fully offline via file:// (web fonts embedded too):
  standalone/ultrafast-bench.html        <- index.html (home)
  standalone/ultrafast-bench-blog.html   <- details.html (Blog)
CSS, JS, images (also the ones main.js builds as 'assets/img/' + X + '.svg') and the video are inlined;
links between the two pages are rewritten to point at each other.

Usage:
  python3 scripts/export_standalone.py [--outdir standalone]
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import re
import urllib.request
from pathlib import Path

SITE_ROOT = Path(__file__).resolve().parents[1]
PAGES = {"index.html": "ultrafast-bench.html", "details.html": "ultrafast-bench-blog.html",
         "index.zh.html": "ultrafast-bench.zh.html", "details.zh.html": "ultrafast-bench-blog.zh.html"}


def to_data_uri(path: Path) -> str:
    ext = path.suffix.lower()
    mime = {".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
            ".mp4": "video/mp4", ".webp": "image/webp"}.get(ext) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def safe_inline_script(js: str) -> str:
    return re.sub(r"</(script)", r"<\/\1", js, flags=re.IGNORECASE)


def asset_map(site_root: Path) -> dict[str, str]:
    m: dict[str, str] = {}
    for sub in ("img", "video"):
        d = site_root / "assets" / sub
        if d.is_dir():
            for p in sorted(d.iterdir()):
                if p.is_file() and not p.name.startswith("._"):
                    m[f"assets/{sub}/{p.name}"] = to_data_uri(p)
    return m


def inline_assets(text: str, amap: dict[str, str]) -> str:
    # drop cache-busting queries on local assets, then swap every literal path for its data URI (longest first)
    text = re.sub(r"(assets/(?:img|video)/[A-Za-z0-9._-]+)\?v=[0-9]+", r"\1", text)
    for rel, uri in sorted(amap.items(), key=lambda kv: -len(kv[0])):
        text = text.replace(rel, uri)
    return text


FONT_CACHE = SITE_ROOT / "scripts" / "fonts_cache"
FONT_SUBSETS = ("latin", "latin-ext")   # the page is English; other scripts fall back to system fonts
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def _fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def embedded_fonts_css(css_url: str) -> str:
    """@font-face rules for the Google Fonts stylesheet, with the woff2 files inlined (cached under scripts/fonts_cache)."""
    FONT_CACHE.mkdir(parents=True, exist_ok=True)
    css_path = FONT_CACHE / "fonts.css"
    if not css_path.exists():
        css_path.write_bytes(_fetch(css_url))
    css = css_path.read_text(encoding="utf-8")
    # variable fonts: Google lists one rule per weight, all pointing at the same file. Merge them into one rule
    # with a weight range, so every file is embedded once.
    groups: dict[tuple, dict] = {}
    for subset, block in re.findall(r"/\* ([a-z-]+) \*/\s*(@font-face \{[^}]*\})", css):
        if subset not in FONT_SUBSETS:
            continue
        g = lambda k: (re.search(k + r":\s*([^;]+);", block) or [None, ""])[1].strip()
        url = (re.search(r"url\((https://[^)]+\.woff2)\)", block) or [None, ""])[1]
        if not url:
            continue
        key = (g("font-family"), g("font-style"), url, g("unicode-range"), subset)
        groups.setdefault(key, {"w": []})["w"].append(int(g("font-weight") or 400))
    out = []
    for (fam, style, url, urange, subset), v in groups.items():
        local = FONT_CACHE / re.sub(r"[^A-Za-z0-9._-]", "_", url.split("/s/", 1)[-1])
        if not local.exists():
            local.write_bytes(_fetch(url))
        uri = "data:font/woff2;base64," + base64.b64encode(local.read_bytes()).decode("ascii")
        w = sorted(v["w"]); weight = str(w[0]) if len(w) == 1 else f"{w[0]} {w[-1]}"
        out.append(f"/* {subset} */\n@font-face {{ font-family: {fam}; font-style: {style}; font-weight: {weight}; font-display: swap; "
                   f"src: url({uri}) format('woff2'); unicode-range: {urange}; }}")
    return "\n".join(out)


def embed_fonts(html: str) -> str:
    m = re.search(r'<link\s+rel="stylesheet"\s+href="(https://fonts\.googleapis\.com/css2\?[^"]+)"\s*/?>', html)
    if not m:
        return html
    css = embedded_fonts_css(m.group(1).replace("&amp;", "&"))
    html = html.replace(m.group(0), "<style>\n" + css + "\n</style>")
    return re.sub(r'\s*<link\s+rel="preconnect"\s+href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>', "", html)


def rewrite_links(html: str, page: str) -> str:
    for src, dst in PAGES.items():
        html = re.sub(r'(["\'])' + re.escape(src) + r'(#[^"\']*)?\1', lambda m: m.group(1) + dst + (m.group(2) or "") + m.group(1), html)
        html = html.replace('replace("' + src + '"', 'replace("' + dst + '"')
    return html


def build(site_root: Path, page: str, out_path: Path, amap: dict[str, str]) -> None:
    html = (site_root / page).read_text(encoding="utf-8")
    html = embed_fonts(html)

    css_pat = re.compile(r'<link\s+rel="stylesheet"\s+href="(assets/css/[^"?]+)(?:\?[^"]*)?"\s*/?>')
    html, n_css = css_pat.subn(lambda m: "<style>\n" + inline_assets((site_root / m.group(1)).read_text(encoding="utf-8"), amap) + "\n</style>", html)
    assert n_css >= 1, f"no site.css link in {page}"

    # non-deferred scripts (the zh dictionary) are inlined where they stand
    html = re.sub(r'<script\s+src="(assets/js/[^"?]+)(?:\?[^"]*)?"\s*></script>',
                  lambda m: "<script>\n" + safe_inline_script((site_root / m.group(1)).read_text(encoding="utf-8")) + "\n</script>", html)
    js_pat = re.compile(r'\s*<script\s+defer\s+src="(assets/js/[^"?]+)(?:\?[^"]*)?"\s*></script>')
    files: list[str] = []
    html = js_pat.sub(lambda m: (files.append(m.group(1)), "")[1], html)
    assert files, f"no deferred scripts in {page}"

    dyn = re.compile(r"assets/img/' \+ ([^+]+?) \+ '\.(svg|png)")
    dyn2 = re.compile(r"assets/img/' \+ (\([^()]*\)) \+ '")   # 'assets/img/' + (cond ? "a.png" : x + ".svg") + '
    dyn_sub = lambda t: dyn2.sub(lambda m: "' + (window.__UFB_ASSETS['assets/img/' + " + m.group(1) + "] || '') + '",
                                 dyn.sub(lambda m: "' + (window.__UFB_ASSETS['assets/img/' + " + m.group(1) + " + '." + m.group(2) + "'] || '') + '", t))
    html = inline_assets(dyn_sub(html), amap)
    html = rewrite_links(html, page)
    # the image map goes into <head>, so inline scripts in the body can use it too
    pages_js = json.dumps({"index": PAGES["index.html"], "details": PAGES["details.html"], "indexZh": PAGES["index.zh.html"], "detailsZh": PAGES["details.zh.html"]})
    head_js = f"<script>\nwindow.__UFB_PAGES = {pages_js};\nwindow.__UFB_ASSETS = {safe_inline_script(json.dumps({k: v for k, v in amap.items() if k.startswith('assets/img/')}))};\n</script>"
    html = re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + "\n" + head_js, html, count=1)

    blocks = []
    for rel in files:
        js = (site_root / rel).read_text(encoding="utf-8")
        js = dyn_sub(js)
        js = inline_assets(js, amap)
        blocks.append(f"<!-- inlined: {rel} -->\n<script>\n{safe_inline_script(js)}\n</script>")
    assert "</body>" in html, f"missing </body> in {page}"
    html = html.replace("</body>", "\n".join(blocks) + "\n</body>", 1)

    left = re.findall(r'(?:src|href|poster)=["\']assets/[^"\']+["\']', html)
    assert not left, f"un-inlined local assets in {page}: {left[:5]}"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    print(f"{page} -> {out_path} ({out_path.stat().st_size / 1024:.0f} KiB, {len(files)} scripts inlined)")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--outdir", type=Path, default=SITE_ROOT / "standalone")
    a = p.parse_args()
    outdir = a.outdir if a.outdir.is_absolute() else SITE_ROOT / a.outdir
    amap = asset_map(SITE_ROOT)
    for page, name in PAGES.items():
        build(SITE_ROOT, page, outdir / name, amap)


if __name__ == "__main__":
    main()
