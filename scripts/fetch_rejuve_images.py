#!/usr/bin/env python3
"""Politely fetch official Re.juve Indonesia product images from rejuve.co.id Shopify catalog.

Downloads matched single-bottle product photos locally into public/images/menus/
so the Next.js app never hotlinks external URLs. Respects polite rate limits (~2 req/s).
"""

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_EN = ROOT / "data" / "rejuve_menu_verified_en.json"
OUT_DIR = ROOT / "public" / "images" / "menus"
MANIFEST_PATH = ROOT / "data" / "rejuve_images_manifest.json"
CATALOG_DUMP = ROOT / "data" / "rejuve_shopify_catalog_cache.json"

UA = "RejuvePersonalMenuExplorer/1.0 (personal non-commercial study)"

ALIASES = {
    "u-glw": ["u.glw", "u.glow", "uglw", "uglow"],
    "i-glw": ["i.glw", "i.glow", "iglw", "iglow"],
    "s-green": ["s.green", "s green", "super green", "sgreen"],
    "ever-glow": ["ever.glow", "ever glow", "everglow"],
    "signature-orange": ["signature orange", "golden orange"],
    "signature-apple": ["signature apple", "golden apple"],
    "tropic-apple": ["tropic apple", "glowing golden"],
    "tropic-orange": ["tropic orange", "tropic golden"],
    "chocolate-high": ["chocolate high", "chocolate h1gh", "choco high"],
    "chocolate-high-almond": ["chocolate high almond", "chocolate high with almond", "chocolate h1gh almond"],
    "dark-choco-high-almond": ["dark choco high almond", "dark choco h1gh almond", "dark chocolate high almond"],
    "matcha-high-almond": ["matcha high almond", "matcha h1gh almond"],
    "avocacao-high": ["avocacao high", "avocacao h1gh", "avocacao"],
    "firey-beat": ["firey beat", "fiery beat"],
    "firey-apple": ["firey apple", "fiery apple"],
    "turmeric-ginger-shot": ["turmeric ginger shot", "turmeric ginger"],
    "galanga-ginger-shot": ["galanga ginger shot", "galanga ginger"],
    "celery-ginger-shot": ["celery ginger shot", "celery ginger"],
    "curcuma-ginger-shot": ["curcuma ginger shot", "curcuma ginger"],
    "cafe-latte": ["cafe latte", "café latte"],
    "cafe-almond-latte": ["cafe almond latte", "café almond latte", "cafe almond"],
    "mocha-high-almond": ["mocha high with almond", "mocha high almond"],
    "oats-sunrise-violet": ["sunrise violet", "oats on the go sunrise violet"],
    "oats-sunny-green": ["sunny green", "oats on the go sunny green"],
}

BUNDLE_WORDS = [
    "package", "paket", "bundle", "box", "set ", "hamper", "pack of", "3 bottles",
    "4 bottles", "5 bottles", "6 bottles", "7 bottles", "8 bottles", "9 bottles",
    "10 bottles", "12 bottles", "detox", "immunity package", "cepat sembuh",
    "jangan tumbang", "combo", "gift", "cooler bag", "voucher", "custom",
]


def norm(s: str) -> str:
    s = s.lower().replace("é", "e").replace("–", " ").replace("-", " ").replace("_", " ")
    s = re.sub(r"[^a-z0-9.\s]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def fetch_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_all_products():
    products = []
    seen = set()
    endpoints = [
        "https://rejuve.co.id/products.json?limit=250&page={p}",
        "https://rejuve.co.id/collections/all/products.json?limit=250&page={p}",
    ]
    for tmpl in endpoints:
        for page in range(1, 6):
            url = tmpl.format(p=page)
            try:
                data = fetch_json(url)
                batch = data.get("products", [])
                if not batch:
                    break
                added = 0
                for pr in batch:
                    pid = pr.get("id")
                    if pid not in seen:
                        seen.add(pid)
                        products.append(pr)
                        added += 1
                print(f"Fetched {url} -> {len(batch)} items ({added} new)")
                if len(batch) < 250:
                    break
                time.sleep(0.5)
            except Exception as exc:
                print(f"Stop {url}: {exc}")
                break
        if products:
            break
    return products


def is_bundle(title: str) -> bool:
    tl = title.lower()
    return any(w in tl for w in BUNDLE_WORDS)


def score_match(menu: dict, prod: dict) -> float:
    m_id = menu["id"]
    m_name = norm(menu["name"])
    p_title = norm(prod.get("title", ""))
    p_handle = norm(prod.get("handle", ""))
    candidates = [m_name] + [norm(a) for a in ALIASES.get(m_id, [])]

    # Strip size words from product title for cleaner matching
    p_clean = re.sub(r"\b(250\s*ml|435\s*ml|1350\s*ml|1000\s*ml|330\s*ml|50\s*ml|cold pressed juice|cold pressed|elixirs?|smoothies?|wellness shots?|shots?|re\.?juve|new)\b", " ", p_title)
    p_clean = re.sub(r"\s+", " ", p_clean).strip()

    best = 0.0
    for c in candidates:
        c_nodot = c.replace(".", " ").strip()
        p_nodot = p_clean.replace(".", " ").strip()
        pt_nodot = p_title.replace(".", " ").strip()
        if p_clean == c or p_nodot == c_nodot or p_handle == c_nodot:
            best = max(best, 100.0)
        elif re.search(rf"(^|\s){re.escape(c_nodot)}(\s|$)", p_nodot):
            # Penalize extra distinguishing words (e.g. "Chocolate High" matching "Chocolate High Almond")
            extra_tokens = len(set(p_nodot.split()) - set(c_nodot.split()))
            best = max(best, 88.0 - extra_tokens * 12.0)
        elif re.search(rf"(^|\s){re.escape(c_nodot)}(\s|$)", pt_nodot):
            extra_tokens = len(set(pt_nodot.split()) - set(c_nodot.split()))
            best = max(best, 76.0 - extra_tokens * 8.0)

    if best <= 0:
        return 0.0

    # Strongly prefer single bottles over multi-bottle bundles
    if is_bundle(prod.get("title", "")):
        best -= 45.0
    # Prefer 250 ml single bottle image when multiple sizes exist
    if "250" in prod.get("title", "").lower():
        best += 4.0
    if not prod.get("images"):
        return 0.0
    return best


def download_image(url: str, dest_base: Path):
    # Request crisp 640px width from Shopify CDN when supported
    parsed = urllib.parse.urlparse(url)
    qs = urllib.parse.parse_qs(parsed.query)
    if "cdn.shopify.com" in parsed.netloc:
        qs["width"] = ["640"]
        new_q = urllib.parse.urlencode(qs, doseq=True)
        url = urllib.parse.urlunparse(parsed._replace(query=new_q))

    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/webp,image/*,*/*;q=0.8"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        ctype = resp.headers.get("Content-Type", "").lower()
        raw = resp.read()

    if "webp" in ctype or url.lower().split("?")[0].endswith(".webp"):
        ext = ".webp"
    elif "png" in ctype or url.lower().split("?")[0].endswith(".png"):
        ext = ".png"
    else:
        ext = ".jpg"

    out_file = dest_base.with_suffix(ext)
    out_file.write_bytes(raw)
    return out_file, len(raw)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    dataset = json.loads(DATA_EN.read_text(encoding="utf-8"))
    menus = dataset["menus"]

    products = fetch_all_products()
    if not products:
        print("ERROR: Could not fetch any products from rejuve.co.id")
        raise SystemExit(1)

    CATALOG_DUMP.write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Total unique Shopify products discovered: {len(products)}")

    manifest = {}
    unmatched = []
    refused = 0

    for menu in menus:
        scored = []
        for pr in products:
            sc = score_match(menu, pr)
            if sc >= 55.0:
                scored.append((sc, pr))
        scored.sort(key=lambda x: -x[0])

        if not scored:
            unmatched.append(menu["name"])
            continue

        top_score, best_prod = scored[0]
        img = best_prod["images"][0]
        src_url = img.get("src", "")
        if not src_url:
            unmatched.append(menu["name"])
            continue

        try:
            saved_path, size_bytes = download_image(src_url, OUT_DIR / menu["id"])
            manifest[menu["id"]] = {
                "menu_name": menu["name"],
                "local_path": f"/images/menus/{saved_path.name}",
                "width": img.get("width") or 640,
                "height": img.get("height") or 640,
                "bytes": size_bytes,
                "match_score": round(top_score, 1),
                "source_title": best_prod.get("title", ""),
                "source_handle": best_prod.get("handle", ""),
                "source_url": f"https://rejuve.co.id/products/{best_prod.get('handle', '')}",
            }
            print(f"  [OK {top_score:5.1f}] {menu['name']:28s} <- {best_prod.get('title', '')} ({size_bytes // 1024} KB)")
            time.sleep(0.25)
        except Exception as exc:
            print(f"  [ERR] {menu['name']}: {exc}")
            refused += 1
            if refused >= 5:
                print("Too many download errors; stopping politely.")
                break

    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSUMMARY: Matched & downloaded {len(manifest)}/{len(menus)} menu photos.")
    print(f"Unmatched ({len(unmatched)}): {', '.join(unmatched)}")


if __name__ == "__main__":
    main()
