#!/usr/bin/env python3
"""Check Re.juve Shopify sitemap_products_1.xml, collections.json, and custom-orders for additional official bottle photos."""

import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_EN = ROOT / "data" / "rejuve_menu_verified_en.json"
OUT_DIR = ROOT / "public" / "images" / "menus"
MANIFEST_PATH = ROOT / "data" / "rejuve_images_manifest.json"

UA = "RejuvePersonalMenuExplorer/1.0 (personal non-commercial study)"

ALIASES = {
    "ultra-green": ["ultra green", "ultragreen"],
    "mighty-celery": ["mighty celery"],
    "ever-glow": ["ever glow", "ever.glow", "everglow"],
    "radiance-beet": ["radiance beet"],
    "radiance-guava": ["radiance guava"],
    "strawberry-fun": ["strawberry fun"],
    "berries-delight": ["berries delight"],
    "sunny-apple": ["sunny apple"],
    "tropic-sirsak": ["tropic sirsak"],
    "strawberry-sirsak": ["strawberry sirsak"],
    "sunny-sirsak": ["sunny sirsak"],
    "tropic-passion": ["tropic passion"],
    "sunny-passion": ["sunny passion"],
    "coco-kopyor": ["coco kopyor"],
    "tropic-sereh": ["tropic sereh"],
    "tropic-temulawak": ["tropic temulawak"],
    "citrus-golden": ["citrus golden"],
    "firey-apple": ["firey apple", "fiery apple"],
    "firey-calamansi": ["firey calamansi"],
    "curcuma-ginger-shot": ["curcuma ginger"],
    "dark-choco-high-almond": ["dark choco high almond", "dark choco h1gh almond", "dark choco"],
    "matcha-high-almond": ["matcha high almond", "matcha h1gh almond", "matcha high"],
    "avocacao-high": ["avocacao high", "avocacao"],
    "chocolate-mighty": ["chocolate mighty"],
    "violet-almond-milk": ["violet almond"],
    "green-almond-milk": ["green almond"],
    "golden-almond": ["golden almond"],
    "almond-kencur": ["almond kencur"],
    "almond-bandrek": ["almond bandrek"],
    "unsweetened-oatmilk": ["unsweetened oatmilk", "unsweetened oat"],
    "oatmilk": ["oatmilk", "oat milk"],
    "choco-oatmilk": ["choco oatmilk", "choco oat"],
    "cafe-latte": ["cafe latte"],
    "cafe-almond-latte": ["cafe almond"],
    "mocha-latte": ["mocha latte"],
    "mocha-almond-latte": ["mocha almond"],
    "avoccino-high": ["avoccino"],
    "mocha-high": ["mocha high"],
    "mocha-high-almond": ["mocha high with almond", "mocha high almond"],
    "natural-peanut-butter": ["peanut butter", "natural peanut butter"],
}

BUNDLE_WORDS = ["package", "paket", "bundle", "box", "hamper", "pack", "combo", "gift", "cooler", "voucher"]


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def download_img(url: str, dest_base: Path):
    parsed = urllib.parse.urlparse(url)
    qs = urllib.parse.parse_qs(parsed.query)
    if "cdn.shopify.com" in parsed.netloc or "rejuve.co.id" in parsed.netloc:
        qs["width"] = ["640"]
        url = urllib.parse.urlunparse(parsed._replace(query=urllib.parse.urlencode(qs, doseq=True)))
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/webp,image/*,*/*;q=0.8"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        ctype = resp.headers.get("Content-Type", "").lower()
        raw = resp.read()
    ext = ".webp" if "webp" in ctype else (".png" if "png" in ctype else ".jpg")
    out = dest_base.with_suffix(ext)
    out.write_bytes(raw)
    return out, len(raw)


def norm(s: str) -> str:
    s = s.lower().replace("é", "e").replace("-", " ").replace("_", " ").replace(".", " ")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]+", " ", s)).strip()


def main():
    dataset = json.loads(DATA_EN.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {}
    unmatched = [m for m in dataset["menus"] if m["id"] not in manifest]

    # 1. Inspect sitemap_products_1.xml (Shopify includes <image:loc> & <image:title>!)
    discovered = []
    try:
        xml_txt = fetch_text("https://rejuve.co.id/sitemap_products_1.xml")
        root = ET.fromstring(xml_txt)
        ns = {
            "sm": "http://www.sitemaps.org/schemas/sitemap/0.9",
            "img": "http://www.google.com/schemas/sitemap-image/1.1",
        }
        for url_el in root.findall("sm:url", ns):
            loc = url_el.findtext("sm:loc", "", ns)
            img_el = url_el.find("img:image", ns)
            if img_el is not None:
                img_loc = img_el.findtext("img:loc", "", ns)
                img_title = img_el.findtext("img:title", "", ns)
                if img_loc and "/products/" in loc:
                    handle = loc.rstrip("/").split("/")[-1]
                    discovered.append({"title": img_title or handle, "handle": handle, "url": loc, "img": img_loc})
        print(f"Sitemap discovered {len(discovered)} product entries with images")
    except Exception as exc:
        print(f"Sitemap fetch note: {exc}")

    # 2. Also inspect collections.json -> per-collection products.json
    try:
        col_data = json.loads(fetch_text("https://rejuve.co.id/collections.json?limit=250"))
        cols = col_data.get("collections", [])
        print(f"Collections discovered: {len(cols)} ({[c['handle'] for c in cols[:15]]})")
        seen_handles = {d["handle"] for d in discovered}
        for col in cols:
            h = col.get("handle", "")
            if not h:
                continue
            try:
                pdata = json.loads(fetch_text(f"https://rejuve.co.id/collections/{h}/products.json?limit=250"))
                for pr in pdata.get("products", []):
                    ph = pr.get("handle", "")
                    if ph and ph not in seen_handles and pr.get("images"):
                        seen_handles.add(ph)
                        discovered.append({
                            "title": pr.get("title", ph),
                            "handle": ph,
                            "url": f"https://rejuve.co.id/products/{ph}",
                            "img": pr["images"][0]["src"],
                        })
                time.sleep(0.25)
            except Exception:
                pass
    except Exception as exc:
        print(f"Collections fetch note: {exc}")

    print(f"Total unique product entries with images: {len(discovered)}")
    for d in discovered:
        if any(w in d["title"].lower() for w in ["radiance", "sirsak", "passion", "berry", "berries", "strawberry", "matcha", "dark", "avocacao", "violet", "kopyor", "ultra", "celery", "oat", "coffee", "mocha", "latte", "peanut"]):
            print("  CANDIDATE:", d["title"], "->", d["handle"])

    added = 0
    for menu in unmatched:
        mid = menu["id"]
        cands = [norm(menu["name"])] + [norm(a) for a in ALIASES.get(mid, [])]
        best = (0.0, None)
        for item in discovered:
            if any(bw in item["title"].lower() or bw in item["handle"].lower() for bw in BUNDLE_WORDS):
                continue
            t_norm = norm(item["title"])
            h_norm = norm(item["handle"])
            sc = 0.0
            for c in cands:
                if t_norm == c or h_norm == c:
                    sc = max(sc, 100.0)
                elif re.search(rf"(^|\s){re.escape(c)}(\s|$)", t_norm) or re.search(rf"(^|\s){re.escape(c)}(\s|$)", h_norm):
                    extra = len(set(t_norm.split()) - set(c.split()))
                    sc = max(sc, 86.0 - extra * 10.0)
            if sc > best[0]:
                best = (sc, item)

        if best[0] >= 60.0 and best[1]:
            item = best[1]
            try:
                saved, nbytes = download_img(item["img"], OUT_DIR / mid)
                manifest[mid] = {
                    "menu_name": menu["name"],
                    "local_path": f"/images/menus/{saved.name}",
                    "width": 640,
                    "height": 640,
                    "bytes": nbytes,
                    "match_score": round(best[0], 1),
                    "source_title": item["title"],
                    "source_handle": item["handle"],
                    "source_url": item["url"],
                }
                added += 1
                print(f"  [+OK {best[0]:5.1f}] {menu['name']:28s} <- {item['title']} ({nbytes // 1024} KB)")
                time.sleep(0.25)
            except Exception as exc:
                print(f"  [ERR] {menu['name']}: {exc}")

    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nAdded {added} more photos. Total local official photos: {len(manifest)}/{len(dataset['menus'])}")


if __name__ == "__main__":
    main()
