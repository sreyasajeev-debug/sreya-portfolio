#!/usr/bin/env python3
"""Turns the design's .dc.html artboards into a static website in ./public.

Run from the project folder:  python3 tools/build_site.py tools/design-source
(Only needed if you change the design source files. The site in /public is already built.)
"""
import json, os, re, shutil, sys

SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public")

PAGES = {  # design file -> (output file, clean url, title, description)
    "Main":       ("index.html",          "/",               "Sreya Sajeev Kumar K — Product Designer",
                   "Portfolio of Sreya Sajeev Kumar K, a product designer and no-code builder who designs and builds in Figma and Framer."),
    "Dailymattr": ("dailymattr.html",     "/dailymattr",     "Dailymattr — Case study · Sreya Sajeev Kumar K",
                   "How Dailymattr rethinks the way a news app delivers the day's stories."),
    "Agency":     ("mode.html",           "/mode",           "MODE — Case study · Sreya Sajeev Kumar K",
                   "MODE, a fashion hub e-commerce app focused on effortless product discovery."),
    "Simpld":     ("simpld.html",         "/simpld",         "Simpld — Case study · Sreya Sajeev Kumar K",
                   "Simpld, a calm and trustworthy dental clinic management platform."),
    "Parkplus":   ("parkplus.html",       "/parkplus",       "ParkPlus — Case study · Sreya Sajeev Kumar K",
                   "ParkPlus, an app to find, reserve and manage parking spots."),
    "Dashiee":    ("dashiee.html",        "/dashiee",        "DASHIEE — Case study · Sreya Sajeev Kumar K",
                   "DASHIEE, one real-time food ordering system for customers, restaurants and delivery partners."),
    "Coffee":     ("coffee-machine.html", "/coffee-machine", "Coffee Machine — Case study · Sreya Sajeev Kumar K",
                   "A Marshall-inspired espresso machine — product design from sketches to renders."),
}

ASSETS = {}
for line in open(os.path.join(HERE, "assets_map.txt")):
    if line.strip():
        blob, path, name = line.split()
        ASSETS[blob] = (path, name)

FAVICON = ('<link rel="icon" href="data:image/svg+xml,'
           '%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E'
           '%3Crect width=%2264%22 height=%2264%22 rx=%2216%22 fill=%22%230C0C0B%22/%3E'
           '%3Ctext x=%2232%22 y=%2244%22 font-family=%22Arial,sans-serif%22 font-size=%2236%22 '
           'font-weight=%22800%22 text-anchor=%22middle%22 fill=%22%238F7CFF%22%3ES%3C/text%3E%3C/svg%3E">')


def between(text, start, end):
    i = text.index(start) + len(start)
    j = text.index(end, i)
    return text[i:j]


def convert(name):
    out_file, url, title, desc = PAGES[name]
    src = open(os.path.join(SRC, name + ".dc.html"), encoding="utf-8").read()
    helmet = between(src, "<helmet>", "</helmet>")
    xdc = between(src, "<x-dc>", "</x-dc>")
    body_tpl = xdc.replace("<helmet>" + helmet + "</helmet>", "", 1).strip()
    m = re.search(r"<script type=\"text/x-dc\"[^>]*data-props='([^']*)'[^>]*>(.*?)</script>", src, re.S)
    props, code = (m.group(1), m.group(2)) if m else ("{}", "class Component extends DCLogic {}")

    def fix(text):
        # links between artboards -> clean urls
        for k, v in PAGES.items():
            text = text.replace(f'href="{k}.dc.html"', f'href="{v[1]}"')
        # uploaded pictures -> local assets
        def blob(mo):
            b = mo.group(1)
            if b not in ASSETS:
                raise SystemExit(f"Unknown asset {b} in {name}")
            return "/assets/" + ASSETS[b][1]
        return re.sub(r"/_blob/([0-9a-f]{32})", blob, text)

    body_tpl = fix(body_tpl)
    helmet = fix(helmet)
    helmet = re.sub(r"<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*", "", helmet)
    code = fix(code)
    # the canvas capped the splash at 900px; on the web it fills the screen
    body_tpl = body_tpl.replace("min(100vh, 900px)", "100svh")

    canonical = "https://YOUR-DOMAIN" + url
    og_img = "/assets/" + {"Main": "sreya-portrait.jpg", "Dailymattr": "dailymattr-hero.jpg",
                          "Agency": "mode-hero.jpg", "Simpld": "simpld-hero.jpg",
                          "Parkplus": "parkplus-hero.jpg", "Dashiee": "dashiee-hero.jpg",
                          "Coffee": "coffee-cafe.jpg"}[name]
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0C0C0B">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{og_img}">
<meta name="twitter:card" content="summary_large_image">
{FAVICON}
<link rel="preload" href="/fonts/inter-tight-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter-tight-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts.css">
{helmet.strip()}
<link rel="stylesheet" href="/site.css">
</head>
<body>
<div id="dc-root" aria-busy="true"></div>
<template id="dc-template">
{body_tpl}
</template>
<noscript><p style="padding:24px;font-family:sans-serif;color:#ECE8DF">This portfolio needs JavaScript turned on.</p></noscript>
<script type="text/x-dc" data-props='{props}'>{code}</script>
<script src="/dc-lite.js" defer></script>
</body>
</html>
"""
    open(os.path.join(OUT, out_file), "w", encoding="utf-8").write(html)
    print("built", out_file)


if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    for name in PAGES:
        convert(name)
