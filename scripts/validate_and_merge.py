#!/usr/bin/env python3
"""Consolidate, validate, and enrich Re.juve Indonesia verified menu dataset."""

import json
from collections import Counter, defaultdict
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

BENEFIT_PILLARS = [
    {
        "key": "Imunitas & Antioksidan",
        "short": "Imunitas",
        "color": "#10B981",
        "description": "Dukungan daya tahan tubuh, vitamin C, polifenol, antosianin, katekin, dan perlindungan terhadap radikal bebas."
    },
    {
        "key": "Pencernaan & Detoks",
        "short": "Pencernaan",
        "color": "#22C55E",
        "description": "Kandungan serat pangan, pektin, beta-glukan, klorofil, dan enzim alami pendukung kesehatan saluran cerna."
    },
    {
        "key": "Kesehatan Kulit & Mata",
        "short": "Kulit & Mata",
        "color": "#F59E0B",
        "description": "Betakaroten, vitamin C, vitamin E, biotin, lutein, serta antioksidan pelindung kolagen dan penglihatan."
    },
    {
        "key": "Energi & Pemulihan Otot",
        "short": "Energi & Otot",
        "color": "#F97316",
        "description": "Asupan protein whey/nabati, karbohidrat kompleks, kalium, L-sitrulin, dan kafein alami untuk tenaga serta pemulihan."
    },
    {
        "key": "Jantung & Sirkulasi Darah",
        "short": "Jantung & Darah",
        "color": "#E11D48",
        "description": "Nitrat alami buah bit, serat beta-glukan, kalium, zat besi, folat, dan lemak tak jenuh pendukung kardiovaskular."
    },
    {
        "key": "Hidrasi & Elektrolit",
        "short": "Hidrasi",
        "color": "#0EA5E9",
        "description": "Cairan tinggi serta mineral elektrolit alami dari air kelapa, semangka, mentimun, seledri, dan garam laut."
    },
    {
        "key": "Antiinflamasi & Pernapasan",
        "short": "Antiinflamasi",
        "color": "#D97706",
        "description": "Senyawa bioaktif rimpang Nusantara (kurkumin, gingerol, minyak atsiri kencur, temulawak, serai) penghangat dan pereda radang."
    },
    {
        "key": "Metabolisme & Berat Badan",
        "short": "Metabolisme",
        "color": "#8B5CF6",
        "description": "Varian dominan sayur rendah gula alami, rendah kalori, atau kaya serat pengenyang pendukung metabolisme dan kontrol porsi."
    }
]

PILLAR_KEYS = [p["key"] for p in BENEFIT_PILLARS]

CATEGORY_ORDER = [
    "Cold-Pressed Juice",
    "Cold-Pressed Elixirs",
    "Wellness SHOTs",
    "Smoothies",
    "Plant-Based Milk",
    "Cold-Pressed Coffee",
    "Healthy Snacks"
]


def normalize_ingredient(ing: str) -> str:
    """Group close ingredient variants for cross-menu ingredient network analysis."""
    low = ing.lower().strip()
    mapping = [
        ("bayam", "Bayam Organik"),
        ("kale", "Kale Organik"),
        ("seledri", "Batang Seledri Organik"),
        ("mentimun", "Mentimun Organik"),
        ("timun", "Mentimun Organik"),
        ("wortel", "Wortel Organik"),
        ("bit", "Bit Organik"),
        ("nanas", "Nanas"),
        ("apel hijau", "Apel Hijau"),
        ("apel fuji", "Apel"),
        ("apel", "Apel"),
        ("jeruk kalamansi", "Jeruk Kalamansi"),
        ("jeruk", "Jeruk"),
        ("lemon", "Lemon"),
        ("jambu kristal", "Jambu Kristal"),
        ("sirsak", "Sirsak"),
        ("stroberi", "Stroberi"),
        ("kiwi", "Kiwi Hijau"),
        ("semangka", "Semangka"),
        ("markisa", "Markisa"),
        ("air kelapa", "Air Kelapa"),
        ("kopyor", "Kelapa Kopyor"),
        ("biji chia", "Biji Chia"),
        ("kunyit", "Kunyit Segar"),
        ("jahe", "Jahe Segar"),
        ("kencur", "Kencur Segar"),
        ("temulawak", "Temulawak Segar"),
        ("serai", "Serai Segar"),
        ("zizania", "Ekstrak Zizania latifolia"),
        ("kacang almon", "Kacang Almon"),
        ("susu almon", "Kacang Almon"),
        ("oat", "Oat Utuh"),
        ("pisang", "Pisang"),
        ("alpukat", "Alpukat Segar"),
        ("kakao", "Bubuk Kakao"),
        ("matcha", "Matcha Jepang"),
        ("protein whey", "Protein Whey"),
        ("selai kacang", "Selai Kacang Alami"),
        ("kacang tanah", "Kacang Tanah"),
        ("kopi cold-pressed", "Kopi Sumatra Cold-Pressed"),
        ("susu rendah lemak", "Susu Rendah Lemak"),
        ("susu segar", "Susu Segar"),
        ("gula kelapa", "Gula Kelapa Organik"),
        ("garam laut", "Garam Laut"),
        ("granola", "Granola"),
        ("buah naga", "Buah Naga Merah"),
        ("buah beri", "Buah Beri Campuran"),
        ("raspberi", "Raspberi / Beri"),
        ("bluberi", "Bluberi / Beri"),
        ("beri hitam", "Beri Hitam"),
        ("mangga", "Mangga"),
        ("sayuran hijau", "Sayuran Hijau Segar"),
        ("air ro", "Air Reverse Osmosis (RO)")
    ]
    for needle, canonical in mapping:
        if needle in low:
            return canonical
    return ing


def main():
    p1 = json.loads((DATA_DIR / "part1_juices_elixirs_shots.json").read_text(encoding="utf-8"))
    p2 = json.loads((DATA_DIR / "part2_smoothies_milk_coffee_snacks.json").read_text(encoding="utf-8"))
    items = p1 + p2

    seen_ids = set()
    seen_names = set()
    errors = []

    for idx, item in enumerate(items):
        if item["id"] in seen_ids:
            errors.append(f"Duplicate id: {item['id']}")
        if item["name"].lower() in seen_names:
            errors.append(f"Duplicate name: {item['name']}")
        seen_ids.add(item["id"])
        seen_names.add(item["name"].lower())

        if item["category"] not in CATEGORY_ORDER:
            errors.append(f"Unknown category for {item['name']}: {item['category']}")

        scores = item.get("benefit_scores", {})
        if set(scores.keys()) != set(PILLAR_KEYS):
            errors.append(f"Score keys mismatch for {item['name']}")
        for k, v in scores.items():
            if not isinstance(v, int) or not (0 <= v <= 5):
                errors.append(f"Invalid score {k}={v} for {item['name']}")

        for tag in item.get("manfaat_tags", []):
            if tag not in PILLAR_KEYS:
                errors.append(f"Invalid tag {tag} for {item['name']}")
            elif scores.get(tag, 0) < 3:
                errors.append(f"Tag {tag} has low score {scores.get(tag)} for {item['name']}")

        # Enrich with canonical ingredients and plant-based / functional flags
        canon_ings = []
        for ing in item["ingredients"]:
            c = normalize_ingredient(ing)
            if c not in canon_ings:
                canon_ings.append(c)
        item["canonical_ingredients"] = canon_ings

        ing_blob = " ".join(item["ingredients"]).lower()
        has_dairy = any(w in ing_blob for w in ["susu rendah lemak", "susu segar", "protein whey"])
        item["is_plant_based"] = not has_dairy
        item["has_spices"] = any(w in ing_blob for w in ["jahe", "kunyit", "kencur", "temulawak", "serai"])
        item["is_high_protein"] = any(
            w in " ".join(item["key_nutrients"]).lower() for w in ["protein tinggi", "protein (", "protein nabati"]
        ) or "protein whey" in ing_blob
        item["top_benefit"] = max(PILLAR_KEYS, key=lambda k: (scores[k], k in item["manfaat_tags"]))
        item["total_benefit_score"] = sum(scores.values())

    if errors:
        print("VALIDATION ERRORS:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)

    # Compute analytics
    category_counts = {c: sum(1 for x in items if x["category"] == c) for c in CATEGORY_ORDER}
    status_counts = dict(Counter(x["availability_status"] for x in items))

    ingredient_stats = defaultdict(lambda: {"count": 0, "menus": [], "benefit_totals": Counter(), "categories": Counter()})
    for item in items:
        for c_ing in item["canonical_ingredients"]:
            if c_ing in ("Air Reverse Osmosis (RO)", "Garam Laut", "Es"):
                continue
            st = ingredient_stats[c_ing]
            st["count"] += 1
            st["menus"].append(item["id"])
            st["categories"][item["category"]] += 1
            for pk in PILLAR_KEYS:
                if item["benefit_scores"][pk] >= 4:
                    st["benefit_totals"][pk] += item["benefit_scores"][pk]

    top_ingredients = []
    for name, st in sorted(ingredient_stats.items(), key=lambda kv: (-kv[1]["count"], kv[0])):
        top_benefits = [
            {"pillar": k, "weight": v}
            for k, v in st["benefit_totals"].most_common(4)
        ]
        top_ingredients.append({
            "name": name,
            "menu_count": st["count"],
            "menu_ids": st["menus"],
            "categories": dict(st["categories"]),
            "top_benefits": top_benefits
        })

    category_benefit_avg = {}
    for c in CATEGORY_ORDER:
        c_items = [x for x in items if x["category"] == c]
        category_benefit_avg[c] = {
            pk: round(sum(x["benefit_scores"][pk] for x in c_items) / len(c_items), 2)
            for pk in PILLAR_KEYS
        }

    pillar_summary = []
    for p in BENEFIT_PILLARS:
        pk = p["key"]
        strong_items = [x for x in items if x["benefit_scores"][pk] >= 4]
        primary_items = [x for x in items if x["benefit_scores"][pk] == 5]
        pillar_summary.append({
            **p,
            "strong_count": len(strong_items),
            "primary_count": len(primary_items),
            "avg_score": round(sum(x["benefit_scores"][pk] for x in items) / len(items), 2),
            "top_menu_ids": [x["id"] for x in sorted(items, key=lambda x: (-x["benefit_scores"][pk], -x["total_benefit_score"]))[:6]]
        })

    output = {
        "metadata": {
            "brand": "Re.juve Indonesia",
            "official_site": "https://rejuve.co.id",
            "total_menus": len(items),
            "total_categories": len(CATEGORY_ORDER),
            "total_benefit_pillars": len(BENEFIT_PILLARS),
            "unique_ingredients_tracked": len(top_ingredients),
            "category_counts": category_counts,
            "availability_counts": status_counts,
            "methodology_note": (
                "Data dihimpun dari laman resmi Re.juve Indonesia (rejuve.co.id), katalog resmi mitra pengantaran "
                "(GoFood, GrabFood, Tokopedia, Shopee, Halodoc), liputan peluncuran resmi media nasional, dan basis data label gizi. "
                "Setiap menu memisahkan secara eksplisit antara klaim/manfaat resmi Re.juve dan tinjauan gizi berbasis bahan penyusun. "
                "Skor manfaat (0–5) merupakan pemetaan analitis berbasis bukti dari posisi produk resmi dan komposisi bahan guna memudahkan perbandingan visual."
            ),
            "verified_calories_count": sum(1 for x in items if x["calories_250ml"] is not None)
        },
        "categories": CATEGORY_ORDER,
        "benefit_pillars": pillar_summary,
        "category_benefit_averages": category_benefit_avg,
        "top_ingredients": top_ingredients,
        "menus": items
    }

    out_path = DATA_DIR / "rejuve_menu_verified.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"SUCCESS: Wrote {len(items)} verified unique menus to {out_path}")
    print("Category breakdown:", json.dumps(category_counts, ensure_ascii=False))
    print("Availability breakdown:", json.dumps(status_counts, ensure_ascii=False))
    print("Unique tracked ingredients (excl. RO water/sea salt/ice):", len(top_ingredients))
    print("Top 10 ingredients:", [(x["name"], x["menu_count"]) for x in top_ingredients[:10]])


if __name__ == "__main__":
    main()
