"""SEO + AEO build. Run after changing products, prices, the FAQ or the domain:

    python tools/build_seo.py                        # uses SITE below
    python tools/build_seo.py https://your-domain    # or pass the live address

Everything is generated from js/products.js and the visible page text, so search engines and
AI assistants always see exactly what customers see (same names, same prices, same FAQ):
  - <head> tags: canonical, Open Graph, Twitter card, icons             (between <!-- seo:start/end -->)
  - JSON-LD: Organization + founder, WebSite, FAQPage (home), Product ItemList + Breadcrumbs (shop)
  - product cards pre-rendered into the HTML for crawlers that don't run JavaScript
  - robots.txt, sitemap.xml, llms.txt
Needs: node (reads products.js) and playwright + Chrome (pre-renders the cards).
"""
import html
import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

SITE = (sys.argv[1] if len(sys.argv) > 1 else "https://firstpintch.vercel.app").rstrip("/")
ROOT = Path(__file__).resolve().parent.parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
TODAY = date.today().isoformat()

# ---------------------------------------------------------------- data (single source of truth)
data = json.loads(subprocess.check_output(
    ["node", "-e", "global.window={};require('./js/products.js');const w=window;"
                   "console.log(JSON.stringify({cfg:w.FP_CONFIG,cats:w.FP_CATEGORIES,products:w.FP_PRODUCTS}))"],
    cwd=ROOT, text=True, encoding="utf-8"))
CFG, CATS, PRODUCTS = data["cfg"], data["cats"], data["products"]
CAT = {c["id"]: c for c in CATS}
BRAND = "First Pinch Premix"
PHONE = "+91-" + CFG["whatsapp"][2:7] + "-" + CFG["whatsapp"][7:]
FOUNDER = {
    "@type": "Person", "name": "Farida Sadikot",
    "sameAs": ["https://www.instagram.com/recipes.by.farida/", "https://www.youtube.com/@recipesbyfarida5253",
               "https://www.facebook.com/recipes.by.farida/"],
}
ORG = {
    "@type": "Organization", "@id": f"{SITE}/#org", "name": BRAND, "alternateName": "First Pinch",
    "url": f"{SITE}/", "logo": f"{SITE}/assets/logo.png", "image": f"{SITE}/assets/og.jpg",
    "description": "Homemade premixes: café-style mocktail premixes, wellness powders, sharbats and mukhwas, ordered on WhatsApp.",
    "founder": FOUNDER, "sameAs": [CFG["instagram"]],
    "contactPoint": {"@type": "ContactPoint", "telephone": PHONE, "contactType": "sales",
                     "availableLanguage": ["English", "Hindi"]},
}
WEBSITE = {"@type": "WebSite", "@id": f"{SITE}/#website", "url": f"{SITE}/", "name": BRAND,
           "inLanguage": "en-IN", "publisher": {"@id": f"{SITE}/#org"}}


def rs(n):
    return f"₹{n:g}"


def product_ld(p):
    item = {"@type": "Product", "name": p["name"], "description": p["desc"], "image": f"{SITE}/{p['image']}",
            "brand": {"@type": "Brand", "name": BRAND}, "category": CAT[p["category"]]["name"],
            "url": f"{SITE}/shop#{p['category']}"}
    priced = [v for v in p["variants"] if v.get("price") is not None]
    if len(priced) == 1:
        item["offers"] = {"@type": "Offer", "price": priced[0]["price"], "priceCurrency": "INR",
                          "url": item["url"], "seller": {"@id": f"{SITE}/#org"}}
    elif priced:
        item["offers"] = {"@type": "AggregateOffer", "lowPrice": min(v["price"] for v in priced),
                          "highPrice": max(v["price"] for v in priced), "offerCount": len(priced),
                          "priceCurrency": "INR", "url": item["url"], "seller": {"@id": f"{SITE}/#org"}}
    return item


def faq_from(page_html):
    out = []
    for q, a in re.findall(r"<details[^>]*><summary>(.*?)</summary><p>(.*?)</p></details>", page_html, re.S):
        strip = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
        out.append({"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}})
    return out


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **obj},
                                                              ensure_ascii=False, separators=(",", ":")) + "</script>"


# ---------------------------------------------------------------- <head> block per page
def head_block(page, path, src):
    title = html.unescape(re.search(r"<title>(.*?)</title>", src, re.S).group(1))
    desc = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', src).group(1))
    url = f"{SITE}/{path}"
    a = lambda s: html.escape(s, quote=True)
    tags = [
        f'<link rel="canonical" href="{url}">',
        '<meta name="robots" content="index, follow, max-image-preview:large">',
        '<link rel="icon" href="assets/favicon.png">',
        '<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">',
        f'<meta property="og:site_name" content="{BRAND}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="en_IN">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:title" content="{a(title)}">',
        f'<meta property="og:description" content="{a(desc)}">',
        f'<meta property="og:image" content="{SITE}/assets/og.jpg">',
        '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{a(BRAND)}: café-style drinks, ready in 30 seconds">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{a(title)}">',
        f'<meta name="twitter:description" content="{a(desc)}">',
        f'<meta name="twitter:image" content="{SITE}/assets/og.jpg">',
    ]
    graph = [ORG, WEBSITE]
    if page == "index.html":
        graph.append({"@type": "WebPage", "@id": url + "#page", "url": url, "name": title, "description": desc,
                      "isPartOf": {"@id": f"{SITE}/#website"}, "about": {"@id": f"{SITE}/#org"}, "inLanguage": "en-IN"})
        faq = faq_from(src)
        if faq:
            graph.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": faq})
    else:
        graph.append({"@type": "CollectionPage", "@id": url + "#page", "url": url, "name": title, "description": desc,
                      "isPartOf": {"@id": f"{SITE}/#website"}, "inLanguage": "en-IN",
                      "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [
                          {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{SITE}/"},
                          {"@type": "ListItem", "position": 2, "name": "Shop", "item": url}]},
                      "mainEntity": {"@type": "ItemList", "numberOfItems": len(PRODUCTS), "itemListElement": [
                          {"@type": "ListItem", "position": i + 1, "item": product_ld(p)} for i, p in enumerate(PRODUCTS)]}})
    tags.append(ld({"@graph": graph}))
    return "<!-- seo:start (generated by tools/build_seo.py, do not edit by hand) -->\n" + "\n".join(tags) + "\n<!-- seo:end -->"


def put_head(src, block):
    if "<!-- seo:start" in src:
        return re.sub(r"<!-- seo:start.*?<!-- seo:end -->", lambda m: block, src, count=1, flags=re.S)
    return src.replace('<link rel="icon" href="assets/favicon.png">', block, 1)


# ---------------------------------------------------------------- pre-render product cards into the HTML
def prerender():
    from playwright.sync_api import sync_playwright
    targets = {"index.html": ["cats", "mocktailGrid", "wellnessGrid", "moreGrid"], "shop.html": ["shopBlocks"]}
    out = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME)
        for page, ids in targets.items():
            pg = b.new_page()
            pg.add_init_script("try{sessionStorage.setItem('fp_seen','1')}catch(e){}")
            pg.goto((ROOT / page).as_uri(), wait_until="load")
            pg.wait_for_timeout(300)
            for i in ids:
                inner = pg.evaluate(f"document.getElementById('{i}').innerHTML")
                out[(page, i)] = re.sub(r'class="([^"]*?)\s+in"', r'class="\1"', inner).strip()
            pg.close()
        b.close()
    return out


def put_prerender(src, cid, inner):
    open_tag = re.search(rf'<(div|section)([^>]*\bid="{cid}"[^>]*)>', src)
    start = open_tag.end()
    if src.startswith("<!--pr-->", start):
        end = src.index("<!--/pr-->", start) + len("<!--/pr-->")
    else:
        end = start
    return src[:start] + "<!--pr-->" + inner + "<!--/pr-->" + src[end:]


rendered = prerender()
for page, path in (("index.html", ""), ("shop.html", "shop")):
    f = ROOT / page
    src = f.read_text(encoding="utf-8")
    for (pg, cid), inner in rendered.items():
        if pg == page:
            src = put_prerender(src, cid, inner)
    src = put_head(src, head_block(page, path, src))
    f.write_text(src, encoding="utf-8")
    print(f"{page}: head + JSON-LD + pre-rendered cards")

# ---------------------------------------------------------------- robots, sitemap, llms.txt
(ROOT / "robots.txt").write_text(
    "# Everyone is welcome, including AI assistants (GPTBot, ClaudeBot, PerplexityBot, Google-Extended).\n"
    f"User-agent: *\nAllow: /\nDisallow: /tools/\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    f"  <url><loc>{SITE}/</loc><lastmod>{TODAY}</lastmod><priority>1.0</priority></url>\n"
    f"  <url><loc>{SITE}/shop</loc><lastmod>{TODAY}</lastmod><priority>0.9</priority></url>\n</urlset>\n", encoding="utf-8")

lines = [f"# {BRAND}", "",
         "> Homemade premixes from First Pinch, founded by Farida Sadikot (the home cook behind Recipes by Farida). "
         "Café-style mocktail premixes that are ready in about 30 seconds, plus wellness powders, sharbats and mukhwas. "
         f"Orders are placed on WhatsApp ({CFG['phoneDisplay']}).", "",
         "## How to order",
         f"- Add products to the cart on {SITE}/shop, then tap \"Place order on WhatsApp\". WhatsApp opens with the order typed in.",
         "- First Pinch replies on WhatsApp to confirm availability, delivery charges and payment.",
         "- Items marked \"price on request\" can still be ordered; the price is confirmed on WhatsApp.", "",
         "## Pages", f"- [Home]({SITE}/): flavour wheel, party calculator, FAQ",
         f"- [Shop]({SITE}/shop): every product with sizes and prices", ""]
for c in CATS:
    lines.append(f"## {c['name']}")
    for p in (x for x in PRODUCTS if x["category"] == c["id"]):
        sizes = []
        for v in p["variants"]:
            s = v["label"] + (f" ({v['note'].lower()})" if v.get("note") else "")
            sizes.append(f"{s}: {rs(v['price']) if v.get('price') is not None else 'price on request'}")
        tier = f" [{p['tier'].title()}]" if p.get("tier") else ""
        lines.append(f"- {p['name']}{tier}: {p['desc']} Sizes: {'; '.join(sizes)}.")
    lines.append("")
lines += ["## FAQ"]
for q in faq_from((ROOT / "index.html").read_text(encoding="utf-8")):
    lines.append(f"- Q: {q['name']}\n  A: {q['acceptedAnswer']['text']}")
lines += ["", "## Links", f"- Instagram: {CFG['instagram']}", f"- Founder: {CFG['founderInstagram']}",
          f"- WhatsApp: https://wa.me/{CFG['whatsapp']}", ""]
(ROOT / "llms.txt").write_text("\n".join(lines), encoding="utf-8")
print(f"robots.txt, sitemap.xml, llms.txt written for {SITE}")
