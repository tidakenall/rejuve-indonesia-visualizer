#!/usr/bin/env python3
"""Translate and validate the verified Re.juve Indonesia menu dataset into clean English."""

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
SRC_PATH = DATA_DIR / "rejuve_menu_verified.json"
OUT_PATH = DATA_DIR / "rejuve_menu_verified_en.json"

PILLAR_MAP = {
    "Imunitas & Antioksidan": "Immunity & antioxidants",
    "Pencernaan & Detoks": "Digestion & detox",
    "Kesehatan Kulit & Mata": "Skin & eye health",
    "Energi & Pemulihan Otot": "Energy & muscle recovery",
    "Jantung & Sirkulasi Darah": "Heart & blood circulation",
    "Hidrasi & Elektrolit": "Hydration & electrolytes",
    "Antiinflamasi & Pernapasan": "Anti-inflammatory & respiratory",
    "Metabolisme & Berat Badan": "Metabolism & weight balance",
}

BENEFIT_PILLARS = [
    {
        "key": "Immunity & antioxidants",
        "short": "Immunity",
        "color": "#10B981",
        "description": (
            "Immune support, vitamin C, polyphenols, anthocyanins, catechins, "
            "and protection against free radicals."
        ),
    },
    {
        "key": "Digestion & detox",
        "short": "Digestion",
        "color": "#22C55E",
        "description": (
            "Dietary fiber, pectin, beta-glucan, chlorophyll, and natural enzymes "
            "that support digestive health."
        ),
    },
    {
        "key": "Skin & eye health",
        "short": "Skin & eyes",
        "color": "#F59E0B",
        "description": (
            "Beta-carotene, vitamin C, vitamin E, biotin, lutein, and antioxidants "
            "supporting collagen and vision."
        ),
    },
    {
        "key": "Energy & muscle recovery",
        "short": "Energy & muscle",
        "color": "#F97316",
        "description": (
            "Whey or plant protein, complex carbohydrates, potassium, L-citrulline, "
            "and natural caffeine for energy and muscle recovery."
        ),
    },
    {
        "key": "Heart & blood circulation",
        "short": "Heart & blood",
        "color": "#E11D48",
        "description": (
            "Natural beetroot nitrates, beta-glucan fiber, potassium, iron, folate, "
            "and unsaturated fats supporting cardiovascular health."
        ),
    },
    {
        "key": "Hydration & electrolytes",
        "short": "Hydration",
        "color": "#0EA5E9",
        "description": (
            "High fluid content and natural electrolytes from coconut water, watermelon, "
            "cucumber, celery, and sea salt."
        ),
    },
    {
        "key": "Anti-inflammatory & respiratory",
        "short": "Anti-inflammatory",
        "color": "#D97706",
        "description": (
            "Bioactive compounds from Indonesian rhizomes and herbs (curcumin, gingerol, "
            "kencur essential oil, temulawak, and lemongrass) for warmth and anti-inflammatory support."
        ),
    },
    {
        "key": "Metabolism & weight balance",
        "short": "Metabolism",
        "color": "#8B5CF6",
        "description": (
            "Vegetable-forward, lower-sugar, lower-calorie, or high-fiber filling options "
            "supporting metabolism and portion balance."
        ),
    },
]

PILLAR_KEYS = [p["key"] for p in BENEFIT_PILLARS]

CATEGORY_ORDER = [
    "Cold-Pressed Juice",
    "Cold-Pressed Elixirs",
    "Wellness SHOTs",
    "Smoothies",
    "Plant-Based Milk",
    "Cold-Pressed Coffee",
    "Healthy Snacks",
]

AVAILABILITY_MAP = {
    "Aktif": "Active",
    "Musiman / Terbatas": "Seasonal / limited",
    "Arsip / Legacy": "Archive / legacy",
}

SUBLINE_MAP = {
    "Almond Milk – Golden Line": "Almond milk — golden line",
    "Almond Milk – Indonesian Heritage": "Almond milk — Indonesian heritage",
    "Beat & Root": "Beat & root",
    "Classic & Fruity": "Classic & fruity",
    "Cold-Pressed Almond Milk": "Cold-pressed almond milk",
    "Cold-Pressed Coffee": "Cold-pressed coffee",
    "Cold-Pressed Coffee (Almond Base)": "Cold-pressed coffee (almond base)",
    "Cold-Pressed Coffee Smoothies": "Cold-pressed coffee smoothies",
    "Cold-Pressed Coffee Smoothies (Almond Base)": "Cold-pressed coffee smoothies (almond base)",
    "Cold-Pressed Oatmilk": "Cold-pressed oatmilk",
    "Digestion & Detox SHOTs (50 ml)": "Digestion & detox shots (50 ml)",
    "Firey Line – Ginger Functional": "Firey line — ginger",
    "Glow & Carrot": "Glow & carrot",
    "Golden Line – Turmeric Functional": "Golden line — turmeric",
    "Green & Vegetable": "Green & vegetable",
    "High-Protein Smoothies": "High-protein smoothies",
    "High-Protein Smoothies (Almond Base)": "High-protein smoothies (almond base)",
    "Hydrating Elixirs": "Hydrating elixirs",
    "Immune Booster SHOTs (50 ml)": "Immune booster shots (50 ml)",
    "Indonesian Heritage": "Indonesian heritage",
    "Indonesian Heritage SHOTs (50 ml)": "Indonesian heritage shots (50 ml)",
    "Kiwi & Berry Line": "Kiwi & berry line",
    "Meal Smoothies": "Meal smoothies",
    "Meal Smoothies (Made to Order)": "Meal smoothies (made to order)",
    "Overnight Oats": "Overnight oats",
    "Passion Line": "Passion line",
    "Protein Smoothies": "Protein smoothies",
    "Radiance Line": "Radiance line",
    "Re.Fresh by Re.juve Smoothies Bowl": "Re.Fresh by Re.juve smoothie bowl",
    "Re.Fresh by Re.juve – Muscle Gain & Mood Booster": "Re.Fresh by Re.juve — muscle gain & mood",
    "Re.juve Food (Jar 250 g)": "Re.juve Food (250 g jar)",
    "Respiratory Relieve SHOTs (50 ml)": "Respiratory relief shots (50 ml)",
    "Sirsak Line": "Sirsak line",
}

CANONICAL_INGREDIENT_MAP = {
    "Air Kelapa": "Coconut water",
    "Air Reverse Osmosis (RO)": "Reverse osmosis (RO) water",
    "Alpukat Segar": "Fresh avocado",
    "Apel": "Apple",
    "Apel Hijau": "Green apple",
    "Batang Seledri Organik": "Organic celery stalk",
    "Bayam Organik": "Organic spinach",
    "Beri Hitam": "Blackberry",
    "Biji Chia": "Chia seeds",
    "Bit Organik": "Organic beetroot",
    "Bluberi / Beri": "Blueberry",
    "Buah Beri Campuran": "Mixed berries",
    "Buah Naga Merah": "Red dragon fruit",
    "Bubuk Kakao": "Cacao powder",
    "Ekstrak Zizania latifolia": "Zizania latifolia (wild rice) extract",
    "Es": "Ice",
    "Garam Laut": "Sea salt",
    "Granola": "Granola",
    "Gula Kelapa Organik": "Organic coconut sugar",
    "Jahe Segar": "Fresh ginger",
    "Jambu Kristal": "Crystal guava",
    "Jeruk": "Orange",
    "Jeruk Kalamansi": "Calamansi lime",
    "Kacang Almon": "Almonds",
    "Kacang Tanah": "Peanuts",
    "Kale Organik": "Organic kale",
    "Kelapa Kopyor": "Kopyor coconut",
    "Kencur Segar": "Fresh kencur (aromatic ginger)",
    "Kiwi Hijau": "Green kiwi",
    "Kopi Sumatra Cold-Pressed": "Cold-pressed Sumatra coffee",
    "Kunyit Segar": "Fresh turmeric",
    "Lemon": "Lemon",
    "Mangga": "Mango",
    "Markisa": "Passion fruit (pulp & seeds)",
    "Matcha Jepang": "Japanese matcha",
    "Mentimun Organik": "Organic cucumber",
    "Nanas": "Pineapple",
    "Oat Utuh": "Whole oats",
    "Pisang": "Banana",
    "Protein Whey": "Whey protein",
    "Raspberi / Beri": "Raspberry",
    "Sayuran Hijau Segar": "Fresh leafy greens",
    "Selai Kacang Alami": "Natural peanut butter",
    "Semangka": "Watermelon",
    "Serai Segar": "Fresh lemongrass",
    "Sirsak": "Soursop (sirsak)",
    "Stroberi": "Strawberry",
    "Susu Rendah Lemak": "Low-fat milk",
    "Susu Segar": "Fresh milk",
    "Temulawak Segar": "Fresh temulawak (Javanese turmeric)",
    "Wortel Organik": "Organic carrot",
}

INGREDIENT_MAP = {
    "Air RO": "Reverse osmosis (RO) water",
    "Air kelapa": "Coconut water",
    "Air kelapa pandan wangi segar": "Fresh fragrant pandan coconut water",
    "Alpukat segar": "Fresh avocado",
    "Apel": "Apple",
    "Apel Fuji": "Fuji apple",
    "Apel hijau": "Green apple",
    "Batang seledri organik": "Organic celery stalk",
    "Bayam organik": "Organic spinach",
    "Beri hitam": "Blackberry",
    "Biji chia": "Chia seeds",
    "Bit organik": "Organic beetroot",
    "Bluberi": "Blueberry",
    "Buah naga merah": "Red dragon fruit",
    "Bubuk kakao": "Cacao powder",
    "Bubuk matcha Jepang": "Japanese matcha powder",
    "Campuran buah beri": "Mixed berries",
    "Daging kelapa kopyor segar": "Fresh kopyor coconut flesh",
    "Ekstrak Zizania latifolia (beras liar)": "Zizania latifolia (wild rice) extract",
    "Es": "Ice",
    "Garam laut": "Sea salt",
    "Garam laut (0,5%)": "Sea salt (0.5%)",
    "Granola": "Granola",
    "Gula kelapa organik": "Organic coconut sugar",
    "Jahe segar": "Fresh ginger",
    "Jambu kristal": "Crystal guava",
    "Jeruk": "Orange",
    "Jeruk kalamansi": "Calamansi lime",
    "Jus nanas murni": "Pure pineapple juice",
    "Kacang almon": "Almonds",
    "Kacang tanah pilihan (99,5%)": "Selected peanuts (99.5%)",
    "Kale organik": "Organic kale",
    "Kencur segar": "Fresh kencur (aromatic ginger)",
    "Kiwi hijau": "Green kiwi",
    "Kopi cold-pressed Sumatra": "Cold-pressed Sumatra coffee",
    "Kunyit segar": "Fresh turmeric",
    "Lemon": "Lemon",
    "Mangga beku": "Frozen mango",
    "Markisa (bulir dan biji asli)": "Passion fruit (real pulp & seeds)",
    "Mentimun organik": "Organic cucumber",
    "Nanas": "Pineapple",
    "Oat utuh": "Whole oats",
    "Pisang": "Banana",
    "Protein whey": "Whey protein",
    "Protein whey cokelat": "Chocolate whey protein",
    "Raspberi": "Raspberry",
    "Sayuran hijau segar": "Fresh leafy greens",
    "Selai kacang alami": "Natural peanut butter",
    "Semangka": "Watermelon",
    "Serai segar": "Fresh lemongrass",
    "Sirsak": "Soursop (sirsak)",
    "Stroberi": "Strawberry",
    "Susu almon tawar": "Unsweetened almond milk",
    "Susu rendah lemak": "Low-fat milk",
    "Susu rendah lemak atau susu almon": "Low-fat milk or almond milk",
    "Susu segar": "Fresh milk",
    "Temulawak segar": "Fresh temulawak (Javanese turmeric)",
    "Wortel organik": "Organic carrot",
}

NUTRIENT_MAP = {
    "Antioksidan Zizania latifolia": "Zizania latifolia antioxidants",
    "Antioksidan alami": "Natural antioxidants",
    "Antioksidan flavanol kakao": "Cacao flavanol antioxidants",
    "Antioksidan kakao": "Cacao antioxidants",
    "Antosianin": "Anthocyanins",
    "Antosianin & Betalain": "Anthocyanins & betalains",
    "Antosianin beri": "Berry anthocyanins",
    "Apigenin & Luteolin": "Apigenin & luteolin",
    "Asam fenolik": "Phenolic acids",
    "Asam folat": "Folate",
    "Asam klorogenat (polifenol kopi)": "Chlorogenic acid (coffee polyphenols)",
    "Asam lemak oleat": "Oleic fatty acid",
    "Beta-glukan": "Beta-glucan",
    "Betakaroten": "Beta-carotene",
    "Betalain & Nitrat alami": "Betalains & natural nitrates",
    "Betasianin": "Betacyanin",
    "Bromelain": "Bromelain",
    "Bromelain & Kuersetin": "Bromelain & quercetin",
    "Elektrolit alami": "Natural electrolytes",
    "Elektrolit alami (kalium & natrium)": "Natural electrolytes (potassium & sodium)",
    "Elektrolit alami (kalium)": "Natural electrolytes (potassium)",
    "Enzim aktinidin": "Actinidin enzyme",
    "Enzim aktinidin & bromelain": "Actinidin & bromelain enzymes",
    "Enzim bromelain": "Bromelain enzyme",
    "Flavanol kakao": "Cacao flavanols",
    "Flavanol kakao & polifenol kopi": "Cacao flavanols & coffee polyphenols",
    "Flavonoid (kuersetin & hesperidin)": "Flavonoids (quercetin & hesperidin)",
    "Flavonoid (kuersetin & kaempferol)": "Flavonoids (quercetin & kaempferol)",
    "Flavonoid hesperidin": "Hesperidin flavonoids",
    "Flavonoid sirsak": "Soursop (sirsak) flavonoids",
    "Flavonoid sitrus": "Citrus flavonoids",
    "Folat": "Folate",
    "Fosfor": "Phosphorus",
    "Gingerol": "Gingerol",
    "Gingerol & Shogaol": "Gingerol & shogaol",
    "Kafein alami": "Natural caffeine",
    "Kalium": "Potassium",
    "Kalium & Magnesium": "Potassium & magnesium",
    "Kalsium": "Calcium",
    "Kalsium (19,95 mg)": "Calcium (19.95 mg)",
    "Kalsium (hingga 116 mg)": "Calcium (up to 116 mg)",
    "Kalsium, Zat besi & Seng": "Calcium, iron & zinc",
    "Karbohidrat (33 g/250 ml)": "Carbohydrates (33 g / 250 ml)",
    "Karbohidrat kompleks": "Complex carbohydrates",
    "Katekin (EGCG)": "Catechins (EGCG)",
    "Klorofil": "Chlorophyll",
    "Kurkumin": "Curcumin",
    "Kurkuminoid": "Curcuminoids",
    "Kurkuminoid & Xantorizol": "Curcuminoids & xanthorrhizol",
    "L-sitrulin": "L-citrulline",
    "L-teanin & Kafein alami": "L-theanine & natural caffeine",
    "Lemak (14 g/250 ml)": "Fat (14 g / 250 ml)",
    "Lemak tak jenuh": "Unsaturated fats",
    "Lemak tak jenuh tunggal": "Monounsaturated fats",
    "Lemak tak jenuh tunggal & ganda": "Mono- & polyunsaturated fats",
    "Likopen": "Lycopene",
    "Lutein & Zeaksantin": "Lutein & zeaxanthin",
    "Magnesium": "Magnesium",
    "Magnesium & Kalium": "Magnesium & potassium",
    "Magnesium & Niasin": "Magnesium & niacin",
    "Mangan": "Manganese",
    "Mangan (20% AKG)": "Manganese (20% DV)",
    "Mangan (50% AKG)": "Manganese (50% DV)",
    "Mangan (55% AKG)": "Manganese (55% DV)",
    "Mangan (60% AKG)": "Manganese (60% DV)",
    "Mangan (70% AKG)": "Manganese (70% DV)",
    "Mangan (80% AKG)": "Manganese (80% DV)",
    "Mangan tinggi": "High manganese",
    "Mineral oat utuh": "Whole oat minerals",
    "Minyak atsiri kencur": "Kencur essential oil",
    "Minyak atsiri serai (sitral)": "Lemongrass essential oil (citral)",
    "Nitrat alami": "Natural nitrates",
    "Nitrat alami & Betalain": "Natural nitrates & betalains",
    "Omega-3 nabati (ALA)": "Plant omega-3 (ALA)",
    "Polifenol apel": "Apple polyphenols",
    "Polifenol beri": "Berry polyphenols",
    "Polifenol kopi & kakao": "Coffee & cacao polyphenols",
    "Polifenol markisa": "Passion fruit polyphenols",
    "Polifenol markisa (piseatanol)": "Passion fruit polyphenols (piceatannol)",
    "Protein": "Protein",
    "Protein (~12 g/250 ml)": "Protein (~12 g / 250 ml)",
    "Protein nabati": "Plant protein",
    "Protein susu": "Dairy protein",
    "Protein tinggi": "High protein",
    "Protein tinggi (15 g/250 ml)": "High protein (15 g / 250 ml)",
    "Protein tinggi (23 g/250 ml)": "High protein (23 g / 250 ml)",
    "Protein tinggi (~24 g/250 ml)": "High protein (~24 g / 250 ml)",
    "Selenium": "Selenium",
    "Serat pangan": "Dietary fiber",
    "Serat pangan (10% AKG)": "Dietary fiber (10% DV)",
    "Serat pangan (14% AKG)": "Dietary fiber (14% DV)",
    "Serat pangan (16% AKG)": "Dietary fiber (16% DV)",
    "Serat pangan (18%–27% AKG)": "Dietary fiber (18%–27% DV)",
    "Serat pangan (19% AKG)": "Dietary fiber (19% DV)",
    "Serat pangan (20% AKG)": "Dietary fiber (20% DV)",
    "Serat pangan (22% AKG)": "Dietary fiber (22% DV)",
    "Serat pangan (26% AKG)": "Dietary fiber (26% DV)",
    "Serat pangan (28% AKG)": "Dietary fiber (28% DV)",
    "Serat pangan (beta-glukan)": "Dietary fiber (beta-glucan)",
    "Serat pangan (pektin)": "Dietary fiber (pectin)",
    "Serat pangan (~5 g/250 ml)": "Dietary fiber (~5 g / 250 ml)",
    "Serat pangan (~8 g/250 ml)": "Dietary fiber (~8 g / 250 ml)",
    "Serat pangan tinggi": "High dietary fiber",
    "Serat pangan tinggi (11 g/sajian)": "High dietary fiber (11 g / serving)",
    "Serat pektin": "Pectin fiber",
    "Vitamin B kompleks": "B-complex vitamins",
    "Vitamin B5": "Vitamin B5",
    "Vitamin B6": "Vitamin B6",
    "Vitamin B7 (Biotin)": "Vitamin B7 (biotin)",
    "Vitamin B9 (Folat)": "Vitamin B9 (folate)",
    "Vitamin B9 / Folat (140% AKG)": "Vitamin B9 / folate (140% DV)",
    "Vitamin C": "Vitamin C",
    "Vitamin C & Selenium": "Vitamin C & selenium",
    "Vitamin C (100% AKG)": "Vitamin C (100% DV)",
    "Vitamin C (130% AKG)": "Vitamin C (130% DV)",
    "Vitamin C (160%–166% AKG)": "Vitamin C (160%–166% DV)",
    "Vitamin C (170% AKG)": "Vitamin C (170% DV)",
    "Vitamin C (30% AKG)": "Vitamin C (30% DV)",
    "Vitamin C (40% AKG)": "Vitamin C (40% DV)",
    "Vitamin C (50% AKG)": "Vitamin C (50% DV)",
    "Vitamin C (60% AKG)": "Vitamin C (60% DV)",
    "Vitamin C (60%–63% AKG)": "Vitamin C (60%–63% DV)",
    "Vitamin C (65% AKG)": "Vitamin C (65% DV)",
    "Vitamin C (70% AKG)": "Vitamin C (70% DV)",
    "Vitamin C (80% AKG)": "Vitamin C (80% DV)",
    "Vitamin C (85% AKG)": "Vitamin C (85% DV)",
    "Vitamin C (hingga 150% AKG)": "Vitamin C (up to 150% DV)",
    "Vitamin E": "Vitamin E",
    "Vitamin K": "Vitamin K",
    "Vitamin K (20% AKG)": "Vitamin K (20% DV)",
    "Vitamin K (30% AKG)": "Vitamin K (30% DV)",
    "Vitamin K (40% AKG)": "Vitamin K (40% DV)",
    "Vitamin K (45% AKG)": "Vitamin K (45% DV)",
    "Xantorizol": "Xanthorrhizol",
    "Zat besi": "Iron",
    "Zat besi & Magnesium": "Iron & magnesium",
    "Zat besi, Magnesium & Kalium": "Iron, magnesium & potassium",
}

MENU_PROSE_EN = {
    "asian-green": {
        "benefit_summary": (
            "A classic refreshing green juice high in fiber and vitamin C to wake up digestion, "
            "support hydration, and help maintain healthy blood pressure."
        ),
        "official_claim": (
            "High in fiber (19% DV), high in vitamin C (60%–63% DV), high in vitamin K, and a source of manganese; "
            "helps refresh the body, wake up digestion, provide hydration, support gradual natural detoxification "
            "(The Morning Catalyst), and help maintain healthy blood pressure and bone health."
        ),
        "ingredient_notes": (
            "Organic spinach provides chlorophyll, vitamin K, and potassium; water-rich organic cucumber supports "
            "hydration; pineapple supplies vitamin C, manganese, and bromelain enzyme; apple adds soluble pectin fiber "
            "and polyphenol antioxidants."
        ),
        "taste_profile": "Crisp and lightly sweet from pineapple and apple, with a gentle leafy green finish.",
    },
    "green-glory": {
        "benefit_summary": (
            "A blend of organic spinach and celery stalk with bright pineapple and orange, high in vitamin C "
            "to support cardiovascular health and immunity."
        ),
        "official_claim": (
            "High in vitamin C (130% DV), high in vitamin K (40% DV), a source of fiber, and a source of calcium; "
            "crafted as an approachable celery juice to help support healthy blood pressure and cholesterol balance."
        ),
        "ingredient_notes": (
            "Organic celery stalk and spinach provide potassium, vitamin K, and phytochemicals that support blood "
            "vessel elasticity; orange and pineapple deliver concentrated vitamin C and natural dietary fiber."
        ),
        "taste_profile": "Bright, sweet-tart orange and pineapple with a light celery aroma.",
    },
    "s-green": {
        "benefit_summary": (
            "A nutrient-dense green juice made from three organic vegetables (also known as Super Green) to support "
            "digestion, ease mild inflammation, and help maintain steady blood pressure."
        ),
        "official_claim": (
            "High in vitamin K (40% DV), high in vitamin C (60% DV), a source of fiber, and contains up to 116 mg "
            "of calcium plus vitamin B9; helps support digestion, counter inflammation, and maintain healthy blood pressure."
        ),
        "ingredient_notes": (
            "Organic spinach, cucumber, and celery stalk supply chlorophyll, potassium, and antioxidant flavonoids; "
            "apple and orange round out vitamin C, folate, and natural dietary fiber."
        ),
        "taste_profile": "Fresh with a more noticeable leafy green character, balanced by sweet-tart apple and orange.",
    },
    "tropic-green": {
        "benefit_summary": (
            "A tropical mix of green kiwi and organic spinach rich in antioxidants, vitamin K, and fiber to support "
            "immunity, digestion, bone strength, and skin radiance."
        ),
        "official_claim": (
            "Rich in vitamin K, vitamin C, calcium, and natural antioxidants; formulated to help maintain bone strength, "
            "support digestive health, boost immunity, and keep skin looking naturally radiant."
        ),
        "ingredient_notes": (
            "Green kiwi and pineapple supply vitamin C, fiber, and natural enzymes (actinidin and bromelain) that "
            "assist protein digestion; organic spinach provides vitamin K, lutein, and plant calcium."
        ),
        "taste_profile": "Bright, tangy-sweet tropical kiwi and pineapple with a very mild spinach note.",
    },
    "green-guava": {
        "benefit_summary": (
            "A crystal guava and organic spinach juice very high in fiber and supplying 100% of daily vitamin C "
            "to support smooth digestion and immune defense."
        ),
        "official_claim": (
            "High in fiber (28% DV), high in vitamin C (100% DV), high in vitamin K (45% DV), and a source of "
            "vitamins B6 and B9; supports regular digestion and combines spinach antioxidants with crystal guava "
            "vitamin C to support the immune system."
        ),
        "ingredient_notes": (
            "Crystal guava is rich in vitamin C and dietary fiber that support gut function and collagen synthesis; "
            "organic spinach adds vitamin K, folate, and natural antioxidants; pineapple rounds out flavor and vitamin C."
        ),
        "taste_profile": "Fresh and gently sweet with crystal guava and pineapple notes and a slightly fuller body.",
    },
    "blazing-kale": {
        "benefit_summary": (
            "An organic kale and celery juice delivering up to 150% DV vitamin C and high fiber to help cover "
            "daily leafy greens, immunity, and bone health."
        ),
        "official_claim": (
            "High in vitamin C (up to 150% DV), high in fiber (20% DV), and a source of calcium; helps maintain "
            "bone health and offers a practical way to get daily leafy greens."
        ),
        "ingredient_notes": (
            "Organic kale is a leafy green rich in calcium, vitamin K, and antioxidants; organic celery stalk supports "
            "fluid balance and blood pressure; orange and pineapple add high vitamin C and bright flavor."
        ),
        "taste_profile": "Fresh sweet-tart orange and pineapple balancing the distinctive taste of kale and celery.",
    },
    "dazzling-kale": {
        "benefit_summary": (
            "A lightly sweet organic kale juice with natural vegetable notes to support metabolism, skin health, "
            "and daily antioxidant intake."
        ),
        "official_claim": (
            "High in vitamin K (40% DV), high in vitamin C (80% DV), contains vitamin B9, and is a source of calcium "
            "and fiber; helps support metabolism and skin health."
        ),
        "ingredient_notes": (
            "Organic kale provides vitamin C, vitamin K, beta-carotene, and calcium; organic cucumber offers light "
            "hydration; pineapple and apple add antioxidants, vitamin C, and soluble fiber."
        ),
        "taste_profile": "Lightly sweet and crisp with natural leafy kale notes.",
    },
    "ultra-green": {
        "benefit_summary": (
            "A vegetable-forward green juice (about 90% vegetables and 10% fruit) low in natural sugars to support "
            "deep detox and metabolic balance."
        ),
        "official_claim": (
            "A predominantly vegetable green juice that is low in sugar and rich in chlorophyll, fiber, vitamin K, "
            "and antioxidants to support deep detoxification and digestive health."
        ),
        "ingredient_notes": (
            "Spinach, kale, cucumber, and celery stalk deliver concentrated chlorophyll, potassium, magnesium, and "
            "fiber with a low glycemic load; Fuji apple and lemon add brightness and vitamin C."
        ),
        "taste_profile": "Very crisp and intensely green, barely sweet, with a clean lemon finish.",
    },
    "mighty-celery": {
        "benefit_summary": (
            "Pure organic celery juice with fresh lemon, low in calories and high in fiber to support hydration, "
            "digestion, blood pressure balance, and uric acid management."
        ),
        "official_claim": (
            "Supplies about 22% of daily fiber needs, low in calories, and rich in micronutrients; supports natural "
            "detoxification, digestive health, uric acid management, and helps maintain healthy blood pressure."
        ),
        "ingredient_notes": (
            "High-water organic celery stalk provides natural electrolytes (potassium and plant sodium) plus luteolin "
            "and apigenin that support anti-inflammatory responses; fresh lemon adds vitamin C and brightness."
        ),
        "taste_profile": "Light, crisp, and mildly savory-herbal celery lifted by bright lemon acidity.",
    },
    "beat-that": {
        "benefit_summary": (
            "A signature organic beetroot juice paired with cucumber, pineapple, and apple to support blood circulation, "
            "heart health, and everyday stamina."
        ),
        "official_claim": (
            "High in vitamin C (70% DV), high in manganese, a source of vitamin K (20% DV), and a source of fiber "
            "(10% DV); an easy way to enjoy beetroot to help maintain heart health, support blood flow, and manage blood pressure."
        ),
        "ingredient_notes": (
            "Organic beetroot provides natural nitrates converted into nitric oxide to help relax blood vessels and "
            "support muscle oxygen delivery, along with antioxidant betalain pigments; cucumber supports hydration "
            "while pineapple and apple add vitamin C."
        ),
        "taste_profile": "Fresh and naturally sweet from apple and pineapple with a soft earthy beetroot note.",
    },
    "beat-guava": {
        "benefit_summary": (
            "A blend of crystal guava, pineapple, and organic beetroot supplying 100% DV vitamin C and high fiber "
            "to support immunity, digestion, and healthy blood pressure."
        ),
        "official_claim": (
            "High in vitamin C (100% DV), high in fiber (26% DV), high in manganese (55% DV), and a source of vitamins "
            "B6 and B9; supports the immune system, helps keep digestion moving, and supports healthy blood pressure with beetroot."
        ),
        "ingredient_notes": (
            "Crystal guava provides high vitamin C and dietary fiber; organic beetroot contributes natural nitrates, "
            "folate, and betalains for vascular health and vitality; pineapple adds manganese and natural brightness."
        ),
        "taste_profile": "Sweet, refreshing tropical guava and pineapple with a light beetroot undertone.",
    },
    "red-rocket": {
        "benefit_summary": (
            "A nutrient-packed blend of organic beetroot, carrot, and celery to help maintain cholesterol and blood "
            "pressure balance while supporting daily performance."
        ),
        "official_claim": (
            "High in vitamin C (50% DV), high in vitamin K (30% DV), a source of fiber and calcium, and rich in "
            "vitamin B9 and iron; combines beetroot and celery stalk to help manage cholesterol, support blood "
            "pressure balance, and maintain daily physical performance."
        ),
        "ingredient_notes": (
            "Organic beetroot and celery stalk support cardiovascular health through natural nitrates and potassium; "
            "organic carrot supplies beta-carotene for eye and skin health; folate and iron support red blood cell "
            "formation and energy."
        ),
        "taste_profile": "Naturally sweet carrot and apple paired with earthy beetroot, celery aroma, and crisp lemon.",
    },
    "tropic-joy": {
        "benefit_summary": (
            "A lively mix of apple, green kiwi, strawberry, and organic beetroot high in vitamin C, fiber, and "
            "vitamin K to support immunity and digestive health."
        ),
        "official_claim": (
            "Part of the Kiwi Line formulated to nourish the body; high in vitamin C (85% DV) to support immune "
            "defense, high in fiber (20% DV) for digestive health, and high in vitamin K (45% DV)."
        ),
        "ingredient_notes": (
            "Green kiwi and strawberry provide vitamin C, antioxidants, and actinidin enzyme to assist protein "
            "digestion; apple adds pectin fiber; organic beetroot contributes betalains and natural nitrates for circulation."
        ),
        "taste_profile": "Bright sweet-tart kiwi and strawberry with a very subtle hint of beetroot.",
    },
    "u-glw": {
        "benefit_summary": (
            "An iconic skincare-from-within blend (widely called u.Glow) very high in vitamin C and beta-carotene "
            "to support collagen synthesis, bright skin, and immunity."
        ),
        "official_claim": (
            "Positioned as 'skincare from within' to help keep skin bright and healthy while supporting natural "
            "collagen formation; high in vitamin C (160%–166% DV), high in vitamin B9/folate (140% DV), high in "
            "vitamin K (30% DV), and a source of fiber (19% DV)."
        ),
        "ingredient_notes": (
            "Orange and pineapple deliver high vitamin C as a cofactor for collagen synthesis and immune defense; "
            "organic carrot supplies beta-carotene (provitamin A) and vitamin K for skin and vision; natural fiber supports digestion."
        ),
        "taste_profile": "Bright, refreshing sweet-tart citrus and pineapple softened by carrot.",
    },
    "i-glw": {
        "benefit_summary": (
            "A Classic Line favorite (widely called i.Glow) of organic carrot, pineapple, and apple rich in "
            "beta-carotene to nourish skin and eyes while refreshing daily energy."
        ),
        "official_claim": (
            "High in vitamin C (40% DV), high in vitamin K (40% DV), a source of manganese (20% DV), and a source of "
            "fiber (10% DV); supports daily skin care for a natural glow from within, helps maintain eye and bone "
            "health, and refreshes everyday energy."
        ),
        "ingredient_notes": (
            "Organic carrot supplies beta-carotene and vitamin K to help protect skin tissue and vision; apple and "
            "pineapple provide natural carbohydrates for energy alongside vitamin C, manganese, pectin fiber, and bromelain."
        ),
        "taste_profile": "Naturally sweet, smooth, and easy to drink with a balanced mix of carrot, apple, and pineapple.",
    },
    "ever-glow": {
        "benefit_summary": (
            "A pineapple-free organic carrot skin-care juice high in vitamins C and K to nourish skin, support "
            "hydration, and help protect cells against premature aging."
        ),
        "official_claim": (
            "High in vitamin C and vitamin K; blended without pineapple using the natural sweetness of carrot to "
            "nourish skin and help protect it from signs of premature aging."
        ),
        "ingredient_notes": (
            "Organic carrot provides beta-carotene for skin and eye health; organic cucumber contributes fluid and "
            "minerals for skin hydration; apple and lemon add vitamin C and antioxidant compounds."
        ),
        "taste_profile": "Lightly sweet carrot and apple, very crisp with refreshing cucumber and lemon notes.",
    },
    "radiance-beet": {
        "benefit_summary": (
            "A Radiance Line blend with wild rice (Zizania latifolia) extract and beetroot to help protect collagen, "
            "support oxygen circulation, and promote a healthy skin tone."
        ),
        "official_claim": (
            "Part of the Radiance Line (Revitalizing Your Energy), high in vitamin C, manganese, and fiber; uses "
            "antioxidant-rich Zizania latifolia extract to help protect collagen from free radicals, support natural "
            "detoxification, promote blood and oxygen circulation, and give skin a healthy glow from within."
        ),
        "ingredient_notes": (
            "Zizania latifolia extract contains phenolic antioxidants that help shield cells from oxidative stress; "
            "beetroot supplies natural nitrates and betalains for blood flow; pineapple, apple, and lemon add vitamin C, fiber, and manganese."
        ),
        "taste_profile": "Crisp sweet-tart tropical fruit and lemon with a gentle earthy beetroot note.",
    },
    "radiance-guava": {
        "benefit_summary": (
            "A Radiance Line blend combining wild rice (Zizania latifolia) extract, crystal guava, and carrot to "
            "support natural collagen production, skin defense against pollution, and hydration."
        ),
        "official_claim": (
            "Part of the Radiance Line (Shield Against Pollution), high in vitamin C, manganese, and fiber; formulated "
            "to support natural collagen production, help defend skin against premature aging from pollution and UV "
            "exposure, and support skin hydration."
        ),
        "ingredient_notes": (
            "Crystal guava provides high vitamin C as a cofactor for collagen synthesis and immune support; carrot "
            "supplies beta-carotene; Zizania latifolia extract adds natural antioxidants for skin cells; pineapple "
            "contributes manganese and fiber."
        ),
        "taste_profile": "Softly sweet and refreshing crystal guava and pineapple with a light carrot finish.",
    },
    "signature-apple": {
        "benefit_summary": (
            "A pure apple and pineapple fruit juice rich in manganese and vitamin C to support smooth digestion "
            "and everyday heart health."
        ),
        "official_claim": (
            "Provides vitamins, minerals, and fiber to support digestion and everyday heart health; high in manganese "
            "(50% DV), high in vitamin C (40% DV), a source of fiber, and a source of calcium."
        ),
        "ingredient_notes": (
            "Apple supplies soluble pectin fiber and quercetin polyphenol antioxidants that support gut health and "
            "healthy heart lipid profiles, while pineapple adds vitamin C, manganese, and bromelain enzyme."
        ),
        "taste_profile": "Naturally sweet, crisp, and light with a gentle tart edge from pineapple.",
    },
    "signature-orange": {
        "benefit_summary": (
            "A blend of orange with a touch of pure pineapple (formerly Golden Orange) very high in vitamin C "
            "to support immunity and skin health."
        ),
        "official_claim": (
            "Delivers very high vitamin C (170% DV) to support immunity and skin health; also high in fiber (26% DV), "
            "high in manganese (70% DV), and a source of calcium."
        ),
        "ingredient_notes": (
            "Orange is rich in vitamin C and hesperidin flavonoids that act as antioxidants and support skin collagen "
            "synthesis, while pineapple adds fiber, manganese, and digestive bromelain enzyme."
        ),
        "taste_profile": "Classic bright orange with balanced sweet-tart flavor and a light tropical pineapple hint.",
    },
    "crush-watermelon": {
        "benefit_summary": (
            "A low-calorie watermelon juice (80 kcal / 250 ml) with pineapple and lemon for crisp daily hydration "
            "and post-activity recovery."
        ),
        "official_claim": (
            "A low-calorie refresher (80 kcal per 250 ml bottle); high in vitamin C (70% DV), a source of fiber "
            "(16% DV), high in manganese (50% DV), and naturally contains electrolytes and L-citrulline."
        ),
        "ingredient_notes": (
            "Water-rich watermelon supplies L-citrulline and lycopene to support hydration, muscle recovery, and "
            "antioxidant protection; pineapple and lemon contribute vitamin C, manganese, and crisp brightness."
        ),
        "taste_profile": "Ultra-refreshing, light, and naturally sweet watermelon with bright lemon and pineapple notes.",
    },
    "strawberry-fun": {
        "benefit_summary": (
            "A sweet, fresh mix of pineapple, strawberry, apple, and beetroot rich in vitamin C, fiber, and "
            "antioxidants to top up daily nutrients and support skin health."
        ),
        "official_claim": (
            "High in dietary fiber, vitamin C, and manganese to help complete daily nutrition and support energy; "
            "in the Skin & Hydration series, its vitamin C and antioxidants help hydrate from within and support "
            "skin renewal and health."
        ),
        "ingredient_notes": (
            "Strawberry provides vitamin C and anthocyanins as antioxidants for skin and immunity; pineapple and apple "
            "add fiber and manganese for digestion; beetroot supplies betalains and natural nitrates for circulation."
        ),
        "taste_profile": "Bright, sweet strawberry and pineapple with a vivid red hue and a very subtle beetroot note.",
    },
    "berries-delight": {
        "benefit_summary": (
            "A four-berry blend with orange and pineapple packed with antioxidants and vitamin C to support immunity "
            "and skin care from within."
        ),
        "official_claim": (
            "Part of the Fruity & Delicious range (and the Skin & Hydration Series), high in vitamin C, natural fiber, "
            "and antioxidants to support immune defense, inner skin hydration, and skin vitality."
        ),
        "ingredient_notes": (
            "Strawberry, raspberry, blueberry, and blackberry supply anthocyanins and polyphenols that help counter "
            "free radicals and support blood vessel health, paired with high vitamin C from orange and pineapple."
        ),
        "taste_profile": "Rich berry flavor, vividly sweet-tart and refreshing with a bright citrus lift.",
    },
    "sunny-apple": {
        "benefit_summary": (
            "A crisp mix of green apple, pineapple, and organic carrot offering natural beta-carotene, vitamin C, "
            "and fiber for everyday wellness."
        ),
        "official_claim": (
            "Made from 100% fresh fruits and vegetables with no added water, sugar, or preservatives as a refreshing "
            "daily source of natural vitamins and antioxidants."
        ),
        "ingredient_notes": (
            "Green apple provides pectin fiber and polyphenols with a lighter tartness; organic carrot supplies "
            "beta-carotene for eye and skin health; pineapple adds vitamin C, manganese, and bromelain."
        ),
        "taste_profile": "Crisp, balanced sweet-tart green apple and pineapple with a soft carrot undertone.",
    },
    "tropic-sirsak": {
        "benefit_summary": (
            "A smooth Sirsak Line blend combining soursop (sirsak), pineapple, apple, and carrot to support immunity, "
            "digestive health, and antioxidant protection."
        ),
        "official_claim": (
            "Part of the Sirsak Line (Tropical Immunity); features soursop (sirsak) rich in vitamin C, antioxidants "
            "(flavonoids, tannins, phenolic acids), and pectin fiber to help support immunity, digestion, natural "
            "anti-inflammatory activity, heart health, and steady blood pressure."
        ),
        "ingredient_notes": (
            "Soursop (sirsak) provides vitamin C, fiber, and phenolic compounds with antioxidant and anti-inflammatory "
            "properties; carrot adds beta-carotene for skin and eyes; pineapple and apple contribute natural sweetness, "
            "vitamin C, and fiber."
        ),
        "taste_profile": "Smooth, tropical, balanced sweet-tart soursop and pineapple with a lightly creamy texture.",
    },
    "strawberry-sirsak": {
        "benefit_summary": (
            "A vibrant mix of soursop (sirsak), strawberry, beetroot, pineapple, and apple rich in antioxidants "
            "to help support immunity, heart health, and digestion."
        ),
        "official_claim": (
            "Part of the Sirsak Line (Tropical Immunity); highlights soursop (sirsak) high in vitamin C, antioxidants, "
            "fiber, and anti-inflammatory properties to support immunity, digestion, heart health, and blood pressure regulation."
        ),
        "ingredient_notes": (
            "Soursop (sirsak) and strawberry provide vitamin C and polyphenol antioxidants; beetroot adds natural "
            "nitrates and betalains for blood flow and cardiovascular support; pineapple and apple supply fiber and digestive enzymes."
        ),
        "taste_profile": "Fuller and brighter sweet-tart soursop and strawberry with a soft earthy beetroot finish.",
    },
    "sunny-sirsak": {
        "benefit_summary": (
            "A bright blend of soursop (sirsak), pineapple, apple, and orange rich in vitamin C and fiber to support "
            "immunity, digestion, and daily refreshment."
        ),
        "official_claim": (
            "Part of the Sirsak Line (Tropical Immunity); pairs soursop (sirsak) high in vitamin C, fiber, and "
            "anti-inflammatory antioxidants with fresh orange to support immunity, digestion, and heart health."
        ),
        "ingredient_notes": (
            "Soursop (sirsak), orange, and pineapple create a concentrated supply of vitamin C and flavonoids for "
            "immune defense and skin tissue, while fiber from soursop and apple supports digestive regularity."
        ),
        "taste_profile": "Bright, light sweet-tart tropical soursop lifted by a crisp orange citrus finish.",
    },
    "tropic-passion": {
        "benefit_summary": (
            "A light tropical drink with coconut water and real passion fruit pulp and seeds for natural hydration, "
            "fiber, and vitamin C."
        ),
        "official_claim": (
            "Part of the Passion Line designed for light, hydrating tropical refreshment using natural coconut water "
            "electrolytes and 100% real passion fruit pulp and seeds (often featured in Energy and Hydration packs)."
        ),
        "ingredient_notes": (
            "Coconut water supplies natural electrolytes to help replace fluids; passion fruit pulp and seeds provide "
            "dietary fiber and polyphenol antioxidants; pineapple and apple add vitamin C."
        ),
        "taste_profile": "Light, sweet-tart tropical passion fruit and pineapple with a crisp crunch from real passion fruit seeds.",
    },
    "sunny-passion": {
        "benefit_summary": (
            "A bright mix of pineapple, carrot, apple, and real passion fruit pulp and seeds high in vitamin C and "
            "beta-carotene to support skin health and immunity."
        ),
        "official_claim": (
            "Part of the Passion Line with 100% real passion fruit pulp and seeds; high in vitamin C for immune "
            "support and carrot beta-carotene to help maintain healthy skin (often featured in Strength and Glow packs)."
        ),
        "ingredient_notes": (
            "Carrot supplies beta-carotene (provitamin A) important for skin and vision; passion fruit and pineapple "
            "provide vitamin C and dietary fiber for digestion and antioxidant support; apple adds natural sweetness and pectin."
        ),
        "taste_profile": "Bright, fruit-forward sweet-tart passion fruit and pineapple with crunchy real seeds.",
    },
    "copacabana": {
        "benefit_summary": (
            "A tropical hydration elixir styled as a natural isotonic drink from coconut water, pineapple, and a pinch "
            "of sea salt to replenish fluids, electrolytes, and support skin health."
        ),
        "official_claim": (
            "Positioned by Re.juve as a refreshing natural isotonic alternative to help rehydrate in warm weather, "
            "support bright skin (vitamin C 65% DV and vitamin B5), aid digestion with high fiber (19% DV), and supply "
            "manganese (60% DV) plus natural pineapple bromelain."
        ),
        "ingredient_notes": (
            "Coconut water and a touch of sea salt supply fluid and natural electrolytes to help maintain fluid balance "
            "after activity; pineapple adds vitamin C, manganese, dietary fiber, and bromelain enzyme."
        ),
        "taste_profile": "Light and deeply refreshing, softly sweet pineapple and coconut water with a subtle savory mineral note.",
    },
    "tropic-chia": {
        "benefit_summary": (
            "A low-calorie chia hydration elixir (70 kcal / 250 ml) to restore fluids while adding soluble fiber "
            "and light fullness."
        ),
        "official_claim": (
            "Positioned by Re.juve as 'smart hydration' high in vitamin C (60% DV), high in manganese (80% DV), and "
            "high in natural chia seed fiber (16% DV) to support immunity, digestion, and everyday recovery."
        ),
        "ingredient_notes": (
            "Coconut water supplies fluids and potassium; chia seeds provide soluble fiber and plant omega-3 (ALA) "
            "that support digestion and satiety; pineapple and lemon add vitamin C, manganese, and bromelain."
        ),
        "taste_profile": "Crisp, bright tropical citrus sweet-tart flavor with softly chewy chia seeds.",
    },
    "coco-kopyor": {
        "benefit_summary": (
            "An elixir of fragrant pandan coconut water, real kopyor coconut flesh, and lemon to replenish fluids and "
            "electrolytes while nourishing skin and hair."
        ),
        "official_claim": (
            "Stated by Re.juve as a cholesterol-free, no-added-sugar natural electrolyte drink that helps replenish "
            "body fluids and ions, containing vitamin B7 (biotin) for skin, nail, and hair health, high fiber (14% DV), "
            "and high vitamin C (30% DV)."
        ),
        "ingredient_notes": (
            "Fragrant pandan coconut water is rich in fluids and electrolytes for rehydration; kopyor coconut flesh "
            "adds dietary fiber, manganese, and plant fats for steady energy; lemon juice provides vitamin C."
        ),
        "taste_profile": "Naturally soft sweetness and fragrant pandan aroma with tender, nutty bits of kopyor coconut.",
    },
    "tropic-sereh": {
        "benefit_summary": (
            "An Indonesian Heritage blend of coconut water, pineapple, lemon, and fresh lemongrass for light hydration, "
            "soothing herbal aroma, and digestive comfort."
        ),
        "official_claim": (
            "Part of Re.juve's Indonesian Heritage line bringing traditional Indonesian spices into a clean, cold-pressed "
            "format with no heating, preservatives, or artificial sweeteners to help rehydrate, refresh the body, "
            "support digestion, and maintain immunity."
        ),
        "ingredient_notes": (
            "Coconut water supplies fluid and natural electrolytes; pineapple and lemon provide vitamin C and bromelain; "
            "lemongrass contains citral essential oil and antioxidants traditionally used for relaxation and digestive comfort."
        ),
        "taste_profile": "Light, crisp sweet-tart tropical fruit layered with a fragrant, soothing lemongrass aroma.",
    },
    "tropic-temulawak": {
        "benefit_summary": (
            "A functional Indonesian Heritage elixir made with fresh temulawak (Javanese turmeric) and coconut water "
            "to support digestion, liver health, and metabolism."
        ),
        "official_claim": (
            "Part of Re.juve's Indonesian Heritage line highlighting native Indonesian fresh temulawak to help support "
            "healthy liver function, kidney function, metabolism, and digestion, alongside natural antioxidant and "
            "anti-inflammatory support."
        ),
        "ingredient_notes": (
            "Temulawak (Curcuma zanthorrhiza) contains curcuminoids and xanthorrhizol with antioxidant and "
            "anti-inflammatory activity supporting liver and digestive health; coconut water supplies electrolytes; "
            "lemon provides vitamin C."
        ),
        "taste_profile": "Crisp citrus tang paired with distinctive earthy temulawak spice and gentle coconut sugar sweetness.",
    },
    "tropic-orange": {
        "benefit_summary": (
            "A blend of orange, pineapple, carrot, and fresh turmeric (also known as Tropic Golden) very high in "
            "vitamin C and curcumin for immunity and anti-inflammatory support."
        ),
        "official_claim": (
            "Marketed as 'sunshine in a bottle' with a fresh turmeric booster rich in antioxidant, anti-inflammatory "
            "curcumin; very high in vitamin C (170% DV), high in fiber, high in manganese (50% DV), and a source of "
            "calcium, iron, and zinc to support immune and bone health."
        ),
        "ingredient_notes": (
            "Orange and pineapple deliver high vitamin C for immune cell protection and skin collagen synthesis; "
            "turmeric supplies anti-inflammatory curcumin; organic carrot contributes beta-carotene for eyes and skin."
        ),
        "taste_profile": "Bright sweet-tart orange and pineapple finishing with warm, earthy turmeric spice.",
    },
    "tropic-apple": {
        "benefit_summary": (
            "A blend of carrot, pineapple, apple, and Indonesian turmeric (formerly Glowing Golden) rich in curcumin "
            "to support immunity, skin health, and digestive comfort."
        ),
        "official_claim": (
            "Combines Indonesian turmeric with carrot, pineapple, and apple to nourish from within; supports immunity, "
            "digestion, relief from premenstrual (PMS) discomfort, and bright skin; high in vitamin C (50% DV) and a "
            "source of vitamin K (30% DV), fiber, and calcium (19.95 mg)."
        ),
        "ingredient_notes": (
            "Turmeric provides curcumin with antioxidant and anti-inflammatory properties; organic carrot adds "
            "beta-carotene for skin and eyes; apple and pineapple supply vitamin C, pectin fiber, and bromelain for digestion."
        ),
        "taste_profile": "Crisp sweet apple and pineapple smoothly paired with warm turmeric aroma.",
    },
    "citrus-golden": {
        "benefit_summary": (
            "A Golden Line blend of fresh turmeric, pineapple, and lemon with no added sugar or water to support "
            "immunity, anti-inflammatory balance, and digestion."
        ),
        "official_claim": (
            "Part of Re.juve's Golden Line spotlighting fresh turmeric for natural antioxidants and anti-inflammatory "
            "support, paired with pineapple and lemon high in vitamin C and bromelain to support immunity and digestion."
        ),
        "ingredient_notes": (
            "Turmeric is rich in curcumin as an anti-inflammatory antioxidant; lemon and pineapple deliver high "
            "vitamin C; pineapple bromelain helps break down protein during digestion."
        ),
        "taste_profile": "Sharp and refreshing, punchy sweet-tart citrus with a warm fresh turmeric finish.",
    },
    "firey-beat": {
        "benefit_summary": (
            "A warming blend of organic beetroot and fresh ginger (95 kcal / 250 ml) to support immune defense, "
            "recovery when feeling run-down, and heart health."
        ),
        "official_claim": (
            "High in vitamin C (70% DV), high in manganese (50% DV), and a source of fiber, vitamin B9, and vitamin K; "
            "crafted as a beetroot and ginger immunity blend to support recovery when under the weather while helping "
            "maintain steady blood pressure and heart health."
        ),
        "ingredient_notes": (
            "Organic beetroot supplies natural nitrates for blood flow and antioxidant betalains; ginger provides "
            "warming, anti-inflammatory gingerol; apple, pineapple, and cucumber add vitamin C and hydration."
        ),
        "taste_profile": "Sweet, fresh fruit and earthy beetroot balanced by a gentle spicy warmth from ginger.",
    },
    "firey-apple": {
        "benefit_summary": (
            "A warming, crisp mix of green apple, organic carrot, pineapple, and fresh ginger to support immunity, "
            "throat comfort, and digestion."
        ),
        "official_claim": (
            "Part of Re.juve's Firey Line combining fresh ginger with green apple, organic carrot, and pineapple to "
            "help support the immune system, bring comforting warmth to the throat, and aid digestive health."
        ),
        "ingredient_notes": (
            "Ginger supplies gingerol that brings warmth to the airways and helps ease digestive discomfort; green "
            "apple and pineapple provide vitamin C and pectin; organic carrot is rich in beta-carotene."
        ),
        "taste_profile": "Crisp sweet-tart green apple and pineapple with a lively, mild ginger kick.",
    },
    "firey-calamansi": {
        "benefit_summary": (
            "A sharp citrus-and-ginger blend of calamansi lime, pineapple, and fresh ginger for throat warmth, "
            "immunity, and respiratory comfort."
        ),
        "official_claim": (
            "Part of Re.juve's functional elixir range made with calamansi lime, pineapple, and fresh ginger to help "
            "meet vitamin C needs, refresh the body, and bring soothing warmth to the throat."
        ),
        "ingredient_notes": (
            "Calamansi lime and pineapple are rich in vitamin C and citrus flavonoids supporting immunity and skin "
            "collagen; ginger supplies warming, anti-inflammatory gingerol to help soothe the throat."
        ),
        "taste_profile": "Fragrant, sharp calamansi lime acidity balanced by pineapple sweetness and spicy ginger warmth.",
    },
    "firey-green-1": {
        "benefit_summary": (
            "The fullest Firey Green recipe with organic cucumber, blending leafy greens, fresh fruit, and ginger "
            "for immunity, digestion, and hydration."
        ),
        "official_claim": (
            "Part of Re.juve's Firey Line combining organic leafy greens with fresh ginger to support immune defense, "
            "digestion, and natural warming comfort."
        ),
        "ingredient_notes": (
            "Organic spinach provides vitamin K, folate, iron, and lutein; organic cucumber supports hydration; ginger "
            "supplies antioxidant, anti-inflammatory gingerol; green apple and pineapple add vitamin C and fiber."
        ),
        "taste_profile": "Light, crisp green vegetables and cucumber with tart-sweet green apple and gentle ginger warmth.",
    },
    "firey-green-2": {
        "benefit_summary": (
            "A citrus-forward Firey Green blend of organic spinach, orange, pineapple, and fresh ginger high in "
            "vitamin C to support immunity and digestion."
        ),
        "official_claim": (
            "Part of Re.juve's Firey Line pairing organic leafy greens with vitamin C-rich fruit and fresh ginger "
            "to support immunity and everyday vitality."
        ),
        "ingredient_notes": (
            "Orange and pineapple deliver high vitamin C that aids plant-iron absorption from organic spinach and "
            "supports immunity; spinach adds folate and chlorophyll; ginger provides anti-inflammatory gingerol."
        ),
        "taste_profile": "Approachable sweet-tart orange and pineapple blended lightly with spinach and warming ginger.",
    },
    "firey-green-3": {
        "benefit_summary": (
            "A balanced Firey Green blend of organic spinach, green apple, pineapple, and fresh ginger for daily "
            "immunity, digestion, and antioxidants."
        ),
        "official_claim": (
            "Part of Re.juve's Firey Line pairing organic leafy greens with fresh fruit and ginger to help support "
            "immunity and provide natural warmth."
        ),
        "ingredient_notes": (
            "Organic spinach supplies vitamin K, folate, iron, and plant antioxidants; green apple and pineapple add "
            "vitamin C, pectin fiber, and bromelain; ginger contributes warming, anti-inflammatory gingerol."
        ),
        "taste_profile": "Crisp sweet-tart green apple and pineapple with a mild leafy note and spicy ginger warmth.",
    },
    "turmeric-ginger-shot": {
        "benefit_summary": (
            "A concentrated 50 ml modern jamu (traditional Indonesian herbal tonic) shot of fresh turmeric and ginger "
            "for daily immune and anti-inflammatory support."
        ),
        "official_claim": (
            "Positioned by Re.juve as Daily Recovery & Immunity Armor (available in the Immune Booster SHOTs Package), "
            "inspired by Indonesian jamu; low in calories, a source of fiber and vitamin C, high in manganese, and "
            "rich in natural anti-inflammatory curcumin to counter free radicals."
        ),
        "ingredient_notes": (
            "High concentrations of fresh turmeric and ginger deliver strong antioxidant and anti-inflammatory "
            "curcumin and gingerol; lemon and green apple supply vitamin C and manganese while balancing the rhizome intensity."
        ),
        "taste_profile": "Concentrated, punchy spicy warmth from fresh ginger and turmeric tempered by sharp lemon and light green apple.",
    },
    "galanga-ginger-shot": {
        "benefit_summary": (
            "A concentrated 50 ml shot of fresh kencur (Kaempferia galanga) and ginger to warm the body, soothe the "
            "throat, support airways, and ease bloating."
        ),
        "official_claim": (
            "Positioned by Re.juve as Warming & Soothing Shield (available in the Respiratory Relieve SHOTs Package) "
            "to warm the body, soothe the throat, support respiratory health, and naturally ease stomach bloating."
        ),
        "ingredient_notes": (
            "Fresh kencur and ginger contain essential oils and gingerol traditionally used for warming comfort, "
            "throat and airway relief, and easing bloating; lemon and green apple add vitamin C."
        ),
        "taste_profile": "Concentrated, strongly aromatic kencur and fiery ginger warmth on the throat with green apple and lemon notes.",
    },
    "celery-ginger-shot": {
        "benefit_summary": (
            "A low-calorie 50 ml concentrate of organic celery stalk and fresh ginger to stimulate digestion, support "
            "natural detox, and ease bloating."
        ),
        "official_claim": (
            "Positioned by Re.juve as Clean Slate & Digest Reset; low in calories and rich in vitamin K and fiber to "
            "help stimulate digestion, support natural detoxification, and reduce stomach bloating."
        ),
        "ingredient_notes": (
            "Organic celery stalk provides vitamin K, fiber, potassium, and apigenin flavonoids supporting digestive "
            "health and normal blood pressure; ginger supplies gingerol to aid digestive motility and ease bloating; "
            "lemon and green apple add vitamin C."
        ),
        "taste_profile": "Sharp, crisp celery and lemon with a spicy ginger kick and a light tart-sweet green apple edge.",
    },
    "curcuma-ginger-shot": {
        "benefit_summary": (
            "A concentrated 50 ml Indonesian rhizome shot of fresh temulawak and ginger to support liver function, "
            "metabolism, digestion, and anti-inflammatory balance."
        ),
        "official_claim": (
            "Part of Re.juve's jamu-inspired Wellness SHOTs made from fresh temulawak, ginger, green apple, and lemon "
            "to support healthy liver function, kidney function, and metabolism, provide natural anti-inflammatory "
            "support, and help ease fatigue."
        ),
        "ingredient_notes": (
            "Temulawak (Curcuma zanthorrhiza) is rich in curcuminoids and xanthorrhizol with antioxidant, "
            "anti-inflammatory, liver, and digestive support properties; ginger supplies warming gingerol; green apple "
            "and lemon contribute vitamin C."
        ),
        "taste_profile": "Concentrated, earthy bittersweet temulawak and fiery ginger balanced by tart lemon and green apple.",
    },
    "chocolate-high": {
        "benefit_summary": (
            "A filling high-protein chocolate smoothie built to fuel energy and support muscle recovery before or "
            "after workouts."
        ),
        "official_claim": (
            "Positioned by Re.juve as a filling snack or meal replacement before or after exercise to fuel energy and "
            "support muscle recovery; rich in protein (~24 g per 250 ml, about 38% DV), a source of fiber, and high "
            "in vitamin C, selenium, and antioxidants."
        ),
        "ingredient_notes": (
            "Chocolate whey protein and low-fat milk provide essential amino acids for muscle tissue repair; banana "
            "and whole oats supply potassium, beta-glucan fiber, and slow-release carbohydrates; natural peanut butter "
            "adds unsaturated fats; cacao powder contributes antioxidant flavanols."
        ),
        "taste_profile": "Rich creamy chocolate with natural banana sweetness and nutty hints of peanut butter and oats.",
    },
    "chocolate-high-almond": {
        "benefit_summary": (
            "An almond-milk high-protein smoothie (350 kcal / 250 ml) supporting muscle recovery, lasting fullness, "
            "and daily antioxidant intake."
        ),
        "official_claim": (
            "Positioned by Re.juve as a high-fiber, antioxidant, high-protein workout smoothie to fuel pre- or "
            "post-exercise energy and muscle recovery, serving as a dairy-milk alternative with vitamin C, selenium, and vitamin E."
        ),
        "ingredient_notes": (
            "Almonds supply antioxidant vitamin E and heart-friendly monounsaturated fats; whey protein supports "
            "muscle synthesis and recovery; whole oats and banana provide dietary fiber and steady energy; cacao adds polyphenols."
        ),
        "taste_profile": "Rich, nutty almond and peanut-butter chocolate sweetened naturally with banana, thick and smooth.",
    },
    "dark-choco-high-almond": {
        "benefit_summary": (
            "An almond-based dark chocolate protein drink delivering 15 g of protein per bottle to help maintain "
            "muscle mass and supply antioxidants."
        ),
        "official_claim": (
            "According to Re.juve's official publications, each 250 ml bottle contains 15 g of protein (comparable to "
            "about three eggs) to help meet daily protein needs, maintain muscle mass, and support body tissue, while "
            "offering a source of fiber and vitamin E as a smarter sweet snack."
        ),
        "ingredient_notes": (
            "Whey protein directly supports muscle maintenance; almonds supply skin-protecting vitamin E and healthy "
            "fats; dark cacao powder provides antioxidant flavanols; organic coconut sugar lends natural sweetness."
        ),
        "taste_profile": "Bold dark cacao flavor with mild coconut sugar sweetness and a smooth, creamy almond finish.",
    },
    "matcha-high-almond": {
        "benefit_summary": (
            "A blend of Japanese matcha, almond milk, and whey protein (15 g protein / bottle) supporting muscle "
            "maintenance and strong antioxidant protection."
        ),
        "official_claim": (
            "According to Re.juve's official publications, each 250 ml bottle contains 15 g of protein (comparable to "
            "about three eggs) to support muscle mass and tissue maintenance, along with fiber, vitamin E, and "
            "antioxidants from Japanese matcha."
        ),
        "ingredient_notes": (
            "Japanese matcha powder contains catechins (EGCG) as potent antioxidants plus caffeine and L-theanine to "
            "support alertness and metabolism; whey protein aids muscle recovery; almonds add vitamin E and monounsaturated fats."
        ),
        "taste_profile": "Earthy, lightly umami Japanese matcha with balanced coconut sugar sweetness and creamy almond texture.",
    },
    "avocacao-high": {
        "benefit_summary": (
            "A smooth, filling avocado and cacao smoothie well suited as a quick breakfast to support energy, heart "
            "health, and digestion."
        ),
        "official_claim": (
            "Recommended by Re.juve as a practical breakfast or meal replacement with an easily digested creamy "
            "texture, high in protein (~12 g), high in fiber (~8 g), calcium, and vitamin C to keep metabolism steady "
            "and avoid mid-day fatigue."
        ),
        "ingredient_notes": (
            "Fresh avocado is rich in heart-supporting monounsaturated oleic acid and high dietary fiber for digestion "
            "and fullness; whey protein and low-fat milk supply protein and calcium; cacao adds flavanol antioxidants."
        ),
        "taste_profile": "Velvety ripe avocado paired with balanced, not-too-sweet cacao chocolate.",
    },
    "chocolate-mighty": {
        "benefit_summary": (
            "A made-to-order thick chocolate meal smoothie with an ice-cream-like texture, packed with protein and "
            "fiber as a healthier dessert or meal replacement."
        ),
        "official_claim": (
            "Positioned by Re.juve as a healthier dessert alternative and filling meal replacement high in protein "
            "and dietary fiber."
        ),
        "ingredient_notes": (
            "Whey protein supports muscle recovery and building; whole oats and granola supply complex carbs and "
            "dietary fiber for longer fullness; natural peanut butter adds healthy fats and plant protein; banana provides potassium."
        ),
        "taste_profile": "Nutty peanut-butter chocolate with a cold, thick ice-cream-like body, crunchy granola, and sweet banana.",
    },
    "red-wonder": {
        "benefit_summary": (
            "A high-fiber dragon fruit and tropical smoothie bowl rich in antioxidants to support digestion, immunity, "
            "and blood health."
        ),
        "official_claim": (
            "Formulated by Re.juve and Re.Fresh by Re.juve as a high-fiber meal replacement rich in vitamin C, "
            "beta-carotene, and antioxidants to support digestive cleansing, blood health, and immune defense."
        ),
        "ingredient_notes": (
            "Red dragon fruit provides betacyanin antioxidants and prebiotic fiber; pineapple and apple add vitamin C "
            "and pectin; spinach supplies iron, folate, and beta-carotene; chia seeds and granola boost fiber and plant omega-3."
        ),
        "taste_profile": "Fresh sweet-tart dragon fruit and pineapple with a spoonable thick texture topped with banana and crisp granola.",
    },
    "green-arrow": {
        "benefit_summary": (
            "A refreshing, filling meal smoothie made with leafy greens, banana, and chia seeds for pre- or "
            "post-workout energy."
        ),
        "official_claim": (
            "Positioned in Re.juve's Meal Smoothies line as a refreshing yet filling energy booster suited for before "
            "or after workouts."
        ),
        "ingredient_notes": (
            "Banana and granola deliver natural energy and potassium for muscle function; chia seeds add soluble "
            "fiber, plant protein, and omega-3; fresh leafy greens contribute micronutrients and immune-supporting antioxidants."
        ),
        "taste_profile": "Fresh leafy green flavor sweetened naturally by banana, thick with chia seeds and crunchy granola.",
    },
    "tropic-matcha": {
        "benefit_summary": (
            "A protein-rich tropical smoothie from Re.Fresh by Re.juve blending mango, pineapple, and Japanese matcha "
            "to support muscle mass and mood."
        ),
        "official_claim": (
            "Listed in the Muscle Gain & Mood Booster category at Re.Fresh by Re.juve, formulated high in protein and "
            "fiber to support muscle building or recovery, boost energy, and lift mood."
        ),
        "ingredient_notes": (
            "Whey protein supports muscle growth and recovery; Japanese matcha provides catechin antioxidants and "
            "L-theanine; mango and pure pineapple juice supply vitamin C, fiber, and bromelain; almond milk adds vitamin E."
        ),
        "taste_profile": "Bright sweet-tart tropical mango and pineapple blended with creamy, earthy Japanese matcha.",
    },
    "cacao-dearest": {
        "benefit_summary": (
            "A made-to-order chocolate and peanut butter smoothie from Re.Fresh by Re.juve high in protein and fiber "
            "to support muscle building and daily energy."
        ),
        "official_claim": (
            "Included in the Muscle Gain & Mood Booster category at Re.Fresh by Re.juve, designed high in protein and "
            "fiber to support muscle recovery and growth while lifting energy and mood."
        ),
        "ingredient_notes": (
            "Whey protein and natural peanut butter supply protein for muscle tissue; banana and oats deliver "
            "slow-release energy and dietary fiber; almond milk and peanut butter add healthy fats and vitamin E; "
            "cacao supplies polyphenol antioxidants."
        ),
        "taste_profile": "Smooth chocolate paired with savory peanut butter and natural banana sweetness, served thick and chilled.",
    },
    "almond-milk": {
        "benefit_summary": (
            "A 100% plant-based, lactose-free cold-pressed almond milk with no stabilizers or preservatives to support "
            "immunity, muscle function, skin health, and blood pressure."
        ),
        "official_claim": (
            "Officially stated by Re.juve as a 100% plant-based drink suitable for vegans and lactose-intolerant "
            "drinkers; naturally nutrient-rich to support muscle function, help regulate blood pressure, and support immunity."
        ),
        "ingredient_notes": (
            "Almonds are rich in vitamin E as a skin-cell antioxidant plus monounsaturated fatty acids and magnesium "
            "supporting heart health and muscle function; organic coconut sugar gives gentle natural sweetness."
        ),
        "taste_profile": "Smooth, creamy, mildly nutty pure almond with light coconut sugar sweetness and a pinch of sea salt.",
    },
    "violet-almond-milk": {
        "benefit_summary": (
            "Cold-pressed almond milk blended with organic beetroot, rich in iron, vitamin C, and vitamin E to support "
            "blood flow, cell renewal, and immunity."
        ),
        "official_claim": (
            "According to official Re.juve product information, Violet Almond Milk is rich in iron, a source of "
            "phosphorus, and high in vitamins C and E; supports blood purification and circulation, cell renewal, "
            "immune health, and blood pressure balance including for expectant mothers."
        ),
        "ingredient_notes": (
            "Organic beetroot provides high-antioxidant betacyanin pigments and natural nitrates that support blood "
            "vessel dilation and liver detox processes; almonds supply vitamin E and monounsaturated fats."
        ),
        "taste_profile": "Creamy, nutty almond paired with a soft, lightly earthy beetroot note and natural coconut sugar.",
    },
    "green-almond-milk": {
        "benefit_summary": (
            "Cold-pressed almond milk enriched with organic spinach for iron, folate, and vitamin E supporting "
            "circulation, skin, eyes, and immunity."
        ),
        "official_claim": (
            "According to Re.juve, this lactose-free, vegan-friendly blend is rich in vitamin E, calcium, magnesium, "
            "iron, and folate from organic spinach; supports muscle function, blood pressure balance, skin health, "
            "immunity, and maternal nutrition."
        ),
        "ingredient_notes": (
            "Organic spinach provides iron, folate, potassium, and lutein and zeaxanthin antioxidants for eye health "
            "and circulation; almonds supply vitamin E, monounsaturated fats, and plant protein."
        ),
        "taste_profile": "Creamy, nutty almond with a gentle fresh spinach note and no harsh grassy aftertaste.",
    },
    "golden-almond": {
        "benefit_summary": (
            "Lactose-free almond milk infused with fresh turmeric (chilled golden milk) rich in curcumin for natural "
            "anti-inflammatory support, energy, and heart health."
        ),
        "official_claim": (
            "Part of Re.juve's Golden Line of lactose-free, preservative-free almond drinks combining plant protein "
            "and magnesium from almonds with antioxidant turmeric curcumin to help ease inflammation and support vitality."
        ),
        "ingredient_notes": (
            "Healthy plant fats in almonds help improve absorption of fat-soluble curcumin from turmeric for "
            "antioxidant and anti-inflammatory support; almonds also supply vitamin E, magnesium, and plant protein."
        ),
        "taste_profile": "Creamy almond milk layered with warm turmeric spice and natural coconut sugar sweetness.",
    },
    "almond-kencur": {
        "benefit_summary": (
            "A modern lactose-free take on traditional beras kencur (spiced rice-and-kencur jamu) made with almond "
            "milk, kencur, ginger, and temulawak to help ease fatigue, warm the body, and support digestion."
        ),
        "official_claim": (
            "In Re.juve's Indonesian Heritage line, this lactose-free, gluten-free blend is formulated to help ease "
            "fatigue and soreness, restore stamina, warm the body, support digestion, and maintain healthy liver function."
        ),
        "ingredient_notes": (
            "Fresh kencur and ginger contain active compounds that bring warming, anti-inflammatory comfort to the "
            "airways; temulawak supplies curcuminoids supporting liver and digestive health; lemon adds vitamin C; "
            "almonds provide vitamin E and healthy fats."
        ),
        "taste_profile": "Creamy almond milk meeting aromatic warm kencur, ginger, and temulawak with a bright hint of lemon.",
    },
    "almond-bandrek": {
        "benefit_summary": (
            "A modern almond-milk version of traditional Indonesian bandrek with fresh ginger and lemongrass to warm "
            "the body, support stamina, and aid digestive comfort and circulation."
        ),
        "official_claim": (
            "Part of Re.juve's 100% plant-based, gluten-free, lactose-free Indonesian Heritage line; positioned to "
            "bring comforting warmth to the stomach, help counter fatigue, support blood circulation, and strengthen immunity."
        ),
        "ingredient_notes": (
            "Fresh ginger supplies anti-inflammatory, thermogenic gingerol that warms the body and supports blood "
            "flow; lemongrass provides calming antioxidants for digestion and airways; almonds contribute vitamin E."
        ),
        "taste_profile": "Fragrant warm ginger and lemongrass blended into smooth almond milk with rich coconut sugar sweetness.",
    },
    "unsweetened-oatmilk": {
        "benefit_summary": (
            "Unsweetened cold-pressed oatmilk made from 100% whole oats rich in beta-glucan fiber to support "
            "cholesterol balance, steady blood sugar, and digestion."
        ),
        "official_claim": (
            "According to Re.juve's official launch notes, the Cold-Pressed Oatmilk line is lactose-free with no added "
            "oils or stabilizers; rich in beta-glucan fiber (~5 g per 250 ml) to help lower LDL cholesterol, stabilize "
            "blood sugar, support insulin sensitivity, extend fullness, and nourish beneficial gut bacteria."
        ),
        "ingredient_notes": (
            "Whole oats are a primary source of soluble beta-glucan fiber that binds cholesterol in the gut, supports "
            "regular digestion, and slows glucose absorption; having no added sweetener makes it well suited for "
            "blood-sugar and weight balance."
        ),
        "taste_profile": "Clean, light, unsweetened, and mildly nutty from whole oats with zero added sweetness.",
    },
    "oatmilk": {
        "benefit_summary": (
            "Original cold-pressed oatmilk from 100% whole oats lightly sweetened with organic coconut sugar, rich in "
            "beta-glucan for heart health, digestion, and lasting fullness."
        ),
        "official_claim": (
            "According to Re.juve's official release, made from 100% whole oats with no added oils, emulsifiers, or "
            "stabilizers; vegan and lactose-intolerant friendly, rich in beta-glucan fiber (~5 g per 250 ml) to help "
            "lower LDL cholesterol, support digestion, and help manage appetite."
        ),
        "ingredient_notes": (
            "Soluble beta-glucan fiber from whole oats supports cardiovascular health, gut microbiota, and lasting "
            "fullness; complex oat carbs and organic coconut sugar supply gentle everyday energy."
        ),
        "taste_profile": "Smooth, mildly nutty whole oat flavor with light natural sweetness from organic coconut sugar.",
    },
    "choco-oatmilk": {
        "benefit_summary": (
            "Chocolate cold-pressed oatmilk made from whole oats and natural cacao powder, combining beta-glucan "
            "fiber with cacao antioxidants."
        ),
        "official_claim": (
            "Part of Re.juve's Cold-Pressed Oatmilk line crafted from 100% whole oats with no added oils, stabilizers, "
            "or preservatives; vegan and lactose-intolerant friendly, rich in beta-glucan fiber for heart and digestive health."
        ),
        "ingredient_notes": (
            "Whole oats deliver soluble beta-glucan fiber supporting cholesterol balance and gut health; cacao powder "
            "adds antioxidant flavanol polyphenols; organic coconut sugar supplies natural energy."
        ),
        "taste_profile": "Gentle sweet-nutty chocolate paired with the naturally light texture of whole oats.",
    },
    "cafe-latte": {
        "benefit_summary": (
            "Low-acid cold-pressed coffee latte from Sumatra Arabica and Robusta beans that is gentler on the stomach "
            "while supporting focus and energy."
        ),
        "official_claim": (
            "According to Re.juve's official Cold-Pressed Coffee release, chilled extraction with cold RO water lowers "
            "acidity so it is gentler on the stomach, with no artificial sweeteners or preservatives and naturally "
            "preserved vitamins, calcium, and magnesium."
        ),
        "ingredient_notes": (
            "Natural caffeine from Sumatra coffee beans supports alertness, focus, and metabolic rate; coffee "
            "chlorogenic acid acts as an antioxidant; fresh milk provides protein and calcium."
        ),
        "taste_profile": "Smooth low-acid Sumatra coffee blended with fresh milk and light caramel-like coconut sugar.",
    },
    "cafe-almond-latte": {
        "benefit_summary": (
            "A lactose-free, low-acid cold-pressed coffee latte made with almond milk for stomach-friendly focus, "
            "energy, and vitamin E."
        ),
        "official_claim": (
            "Made by Re.juve for coffee lovers and lactose-intolerant drinkers; cold-extracted with RO water for lower "
            "acidity and a gentler feel on the stomach, with no preservatives or artificial sweeteners."
        ),
        "ingredient_notes": (
            "Cold-pressed coffee extract provides natural caffeine for focus and chlorogenic acid antioxidants; "
            "almonds replace dairy milk while supplying vitamin E, magnesium, and monounsaturated fats."
        ),
        "taste_profile": "Smooth low-acid coffee paired with nutty almond milk and mild coconut sugar sweetness.",
    },
    "mocha-latte": {
        "benefit_summary": (
            "A blend of low-acid cold-pressed coffee, fresh milk, and cacao powder to support focus, mood, and "
            "antioxidant intake."
        ),
        "official_claim": (
            "Part of Re.juve's Cold-Pressed Coffee line extracted cold without heat so it sits more gently on the "
            "stomach, free of preservatives and artificial sweeteners while keeping natural minerals intact."
        ),
        "ingredient_notes": (
            "Cold-pressed coffee and cacao powder supply polyphenol antioxidants, caffeine, and theobromine supporting "
            "energy, mood, and vascular health; fresh milk adds calcium and protein."
        ),
        "taste_profile": "Balanced smooth chocolate mocha and low-acid Sumatra coffee with natural coconut sugar sweetness.",
    },
    "mocha-almond-latte": {
        "benefit_summary": (
            "A lactose-free almond-milk cold-pressed mocha that is gentler on the stomach and rich in antioxidants "
            "from cacao, coffee, and almonds."
        ),
        "official_claim": (
            "Part of Re.juve's plant-based Cold-Pressed Coffee line suitable for lactose-intolerant drinkers and "
            "gentler on the stomach thanks to cold extraction without heat or preservatives."
        ),
        "ingredient_notes": (
            "Cold-pressed coffee and cacao provide caffeine, theobromine, and polyphenol antioxidants; almonds supply "
            "vitamin E for skin cells plus heart-supporting monounsaturated fats and magnesium."
        ),
        "taste_profile": "Smooth chocolate mocha and low-acid coffee with a creamy, nutty almond base and coconut sugar.",
    },
    "avoccino-high": {
        "benefit_summary": (
            "A filling high-protein avocado and cold-pressed coffee smoothie suited as a breakfast replacement or "
            "pre- and post-workout fuel."
        ),
        "official_claim": (
            "Positioned by Re.juve as a high-fiber, high-protein meal replacement and energy booster to start the day "
            "or support workouts, using low-acid coffee that is gentler on the stomach."
        ),
        "ingredient_notes": (
            "Fresh avocado provides heart-friendly oleic acid and high fiber; oats and whey protein supply complex "
            "carbs and protein for muscle recovery and longer fullness; cold-pressed coffee adds natural caffeine."
        ),
        "taste_profile": "Thick and creamy ripe avocado layered with smooth cold-pressed coffee aroma and a hint of chocolate.",
    },
    "mocha-high": {
        "benefit_summary": (
            "A high-protein, high-fiber mocha coffee smoothie with banana and oats for sustained energy during "
            "active days and workouts."
        ),
        "official_claim": (
            "Positioned by Re.juve as a well-rounded nutritional drink rich in protein, fiber, and antioxidants to "
            "deliver sustained energy and support fitness without feeling heavy."
        ),
        "ingredient_notes": (
            "Banana and oats release energy steadily while providing fiber and potassium; whey protein supports muscle "
            "maintenance and recovery; cold-pressed coffee and cacao supply caffeine and polyphenol antioxidants."
        ),
        "taste_profile": "Smooth chocolate-coffee mocha naturally sweetened with banana, dense and satisfying.",
    },
    "mocha-high-almond": {
        "benefit_summary": (
            "An almond-milk high-protein mocha smoothie combining cold-pressed coffee, oats, and banana with almond "
            "vitamin E."
        ),
        "official_claim": (
            "Part of Re.juve's Cold-Pressed Coffee Smoothies line using an almond-milk base as a dairy alternative; "
            "crafted high in protein, fiber, and energy to support busy schedules and workouts."
        ),
        "ingredient_notes": (
            "Cold-pressed coffee delivers stomach-friendly natural caffeine and polyphenols; whey protein, banana, and "
            "oats support muscle recovery, digestion, and steady energy; almonds add vitamin E and monounsaturated fats."
        ),
        "taste_profile": "Rich mocha chocolate, low-acid coffee, sweet banana, and creamy nutty almond milk in a thick blend.",
    },
    "oats-sunrise-violet": {
        "benefit_summary": (
            "Ready-to-eat overnight oats layered with berries, almond milk, chia seeds, and protein granola delivering "
            "11 g of fiber for a filling breakfast or snack."
        ),
        "official_claim": (
            "According to Re.juve's launch details, designed as a practical healthy breakfast or snack high in fiber "
            "(11 g dietary fiber per serving) and a source of vitamin C, B-complex vitamins, minerals, and complex "
            "carbohydrates for longer-lasting fullness."
        ),
        "ingredient_notes": (
            "Whole oats and chia seeds provide soluble fiber for digestion and satiety; mixed berries add vitamin C "
            "and anthocyanin antioxidants; almonds, pumpkin seeds, olive oil, and whey protein in the granola supply "
            "healthy fats and protein."
        ),
        "taste_profile": "Fresh sweet-tart berries layered with creamy almond-milk oats, light coconut sugar, and crunchy granola.",
    },
    "oats-sunny-green": {
        "benefit_summary": (
            "Ready-to-eat overnight oats with green fruits and vegetables, chia seeds, almond milk, and granola for "
            "high fiber and steady daily energy."
        ),
        "official_claim": (
            "According to Re.juve's launch details, this Oats on the Go variant supplies about 11 g of dietary fiber "
            "per serving along with vitamin C, B-complex vitamins, iron, magnesium, and potassium for a filling healthy "
            "breakfast or snack."
        ),
        "ingredient_notes": (
            "Whole oats and chia seeds support gut health and appetite balance; the green fruit-and-vegetable blend "
            "adds natural vitamins and antioxidants; whey protein, almonds, and pumpkin seeds provide protein and "
            "energy-supporting minerals."
        ),
        "taste_profile": "Light, fresh green fruit-and-vegetable notes paired with creamy almond-milk oats and crunchy granola.",
    },
    "natural-peanut-butter": {
        "benefit_summary": (
            "All-natural peanut butter made from 99.5% peanuts with no added sugar or preservatives, providing plant "
            "protein, dense energy, and heart-friendly fats."
        ),
        "official_claim": (
            "A 250 g Re.juve Food jar crafted under Clean Label principles (99.5% peanuts and a pinch of sea salt with "
            "no preservatives or added sweeteners) to support a healthy lifestyle."
        ),
        "ingredient_notes": (
            "Pure peanuts supply plant protein for muscle maintenance plus mono- and polyunsaturated fats supporting "
            "heart health; having no added sugar helps maintain steady blood sugar and fullness in balanced portions."
        ),
        "taste_profile": "Pure roasted peanut richness with a light sea-salt finish and no added sweetness.",
    },
}

BANNED_BUZZWORDS = [
    "seamless",
    "robust",
    "empower",
    "supercharge",
    "elevate",
    "unlock",
    "world-class",
    "holistic",
    "synergy",
    "game-changer",
    "cutting-edge",
    "unleash",
    "harness",
    "powerhouse",
]

INDONESIAN_LEAK_WORDS = [
    "dan", "yang", "untuk", "dengan", "serta", "dari", "pada", "dalam", "sebagai",
    "membantu", "menjaga", "mendukung", "kesehatan", "tubuh", "pencernaan", "daya",
    "tahan", "imunitas", "serat", "tinggi", "sumber", "kandungan", "alami", "segar",
    "manis", "asam", "lembut", "seimbang", "hangat", "pedas", "khas", "tanpa",
    "tambahan", "gula", "pengawet", "minuman", "jus", "sayuran", "hijau", "buah",
    "kacang", "susu", "rendah", "lemak", "kalori", "protein", "energi", "otot",
    "jantung", "darah", "tekanan", "kolesterol", "kulit", "mata", "tulang",
    "peradangan", "antiinflamasi", "antioksidan", "polifenol", "vitamin",
    "akg", "kkal", "sajian", "porsi", "botol", "harian", "rempah", "rimpang",
    "nusantara", "peluncuran", "menurut", "bagian", "diposisikan", "dirancang",
    "memadukan", "menyumbang", "menyediakan", "memasok", "mengandung",
    "aktif", "musiman", "terbatas", "arsip", "nanas", "bayam", "wortel", "apel",
    "jeruk", "seledri", "mentimun", "jahe", "kunyit", "serai", "pisang", "alpukat",
    "semangka", "stroberi", "markisa", "mangga", "kakao", "almon",
]
# Note: "vitamin", "protein", "kalori" -> wait: "vitamin" and "protein" ARE English words!
# Let's keep only unambiguous Indonesian words in the leak detector.
INDONESIAN_LEAK_WORDS = [
    w for w in INDONESIAN_LEAK_WORDS
    if w not in {"vitamin", "protein", "energi"}  # energi isn't English, keep energi!
]
INDONESIAN_LEAK_WORDS.append("energi")


def translate_and_build():
    src = json.loads(SRC_PATH.read_text(encoding="utf-8"))
    src_menus = src["menus"]
    assert len(src_menus) == 76, f"Expected 76 menus, found {len(src_menus)}"

    translated_menus = []
    for m in src_menus:
        mid = m["id"]
        assert mid in MENU_PROSE_EN, f"Missing English prose translation for menu id: {mid}"
        prose = MENU_PROSE_EN[mid]

        assert m["subline"] in SUBLINE_MAP, f"Unmapped subline: {m['subline']}"
        assert m["availability_status"] in AVAILABILITY_MAP, f"Unmapped status: {m['availability_status']}"

        en_ingredients = []
        for ing in m["ingredients"]:
            assert ing in INGREDIENT_MAP, f"Unmapped ingredient: {ing}"
            en_ingredients.append(INGREDIENT_MAP[ing])

        en_canonical = []
        for c_ing in m["canonical_ingredients"]:
            assert c_ing in CANONICAL_INGREDIENT_MAP, f"Unmapped canonical ingredient: {c_ing}"
            en_canonical.append(CANONICAL_INGREDIENT_MAP[c_ing])

        en_nutrients = []
        for nut in m["key_nutrients"]:
            assert nut in NUTRIENT_MAP, f"Unmapped nutrient: {nut}"
            en_nutrients.append(NUTRIENT_MAP[nut])

        en_scores = {}
        for pk_id, pk_en in PILLAR_MAP.items():
            assert pk_id in m["benefit_scores"], f"Missing score key {pk_id} in {mid}"
            en_scores[pk_en] = m["benefit_scores"][pk_id]

        en_tags = [PILLAR_MAP[t] for t in m["manfaat_tags"]]
        en_top_benefit = max(PILLAR_KEYS, key=lambda k: (en_scores[k], k in en_tags))
        assert en_top_benefit == PILLAR_MAP[m["top_benefit"]], (
            f"Top benefit mismatch for {mid}: {en_top_benefit} vs {PILLAR_MAP[m['top_benefit']]}"
        )

        official_claim = None if m["manfaat_resmi"] is None else prose["official_claim"]

        item = {
            "id": mid,
            "name": m["name"],
            "category": m["category"],
            "subline": SUBLINE_MAP[m["subline"]],
            "availability_status": AVAILABILITY_MAP[m["availability_status"]],
            "ingredients": en_ingredients,
            "key_nutrients": en_nutrients,
            "benefit_summary": prose["benefit_summary"],
            "official_claim": official_claim,
            "ingredient_notes": prose["ingredient_notes"],
            "benefit_tags": en_tags,
            "benefit_scores": en_scores,
            "sizes_ml": m["sizes_ml"],
            "calories_250ml": m["calories_250ml"],
            "taste_profile": prose["taste_profile"],
            "drink_color": m["drink_color"],
            "sources": m["sources"],
            "canonical_ingredients": en_canonical,
            "is_plant_based": m["is_plant_based"],
            "has_spices": m["has_spices"],
            "is_high_protein": m["is_high_protein"],
            "top_benefit": en_top_benefit,
            "total_benefit_score": sum(en_scores.values()),
        }
        assert item["total_benefit_score"] == m["total_benefit_score"], f"Total score mismatch for {mid}"
        translated_menus.append(item)

    # Recompute category_counts & availability_counts
    category_counts = {c: sum(1 for x in translated_menus if x["category"] == c) for c in CATEGORY_ORDER}
    availability_order = ["Active", "Seasonal / limited", "Archive / legacy"]
    availability_counts = {
        s: sum(1 for x in translated_menus if x["availability_status"] == s)
        for s in availability_order
    }

    # Recompute top_ingredients (excluding RO water, sea salt, ice)
    excluded_canon = {"Reverse osmosis (RO) water", "Sea salt", "Ice"}
    ingredient_stats = defaultdict(
        lambda: {"count": 0, "menus": [], "benefit_totals": Counter(), "categories": Counter()}
    )
    for item in translated_menus:
        for c_ing in item["canonical_ingredients"]:
            if c_ing in excluded_canon:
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
            "top_benefits": top_benefits,
        })

    # Recompute category_benefit_averages
    category_benefit_averages = {}
    for c in CATEGORY_ORDER:
        c_items = [x for x in translated_menus if x["category"] == c]
        category_benefit_averages[c] = {
            pk: round(sum(x["benefit_scores"][pk] for x in c_items) / len(c_items), 2)
            for pk in PILLAR_KEYS
        }

    # Recompute benefit_pillars summary
    pillar_summary = []
    for p in BENEFIT_PILLARS:
        pk = p["key"]
        strong_items = [x for x in translated_menus if x["benefit_scores"][pk] >= 4]
        primary_items = [x for x in translated_menus if x["benefit_scores"][pk] == 5]
        pillar_summary.append({
            **p,
            "strong_count": len(strong_items),
            "primary_count": len(primary_items),
            "avg_score": round(sum(x["benefit_scores"][pk] for x in translated_menus) / len(translated_menus), 2),
            "top_menu_ids": [
                x["id"]
                for x in sorted(
                    translated_menus,
                    key=lambda x: (-x["benefit_scores"][pk], -x["total_benefit_score"]),
                )[:6]
            ],
        })

    output = {
        "metadata": {
            "brand": "Re.juve Indonesia",
            "official_site": "https://rejuve.co.id",
            "total_menus": len(translated_menus),
            "total_categories": len(CATEGORY_ORDER),
            "total_benefit_pillars": len(BENEFIT_PILLARS),
            "unique_ingredients_tracked": len(top_ingredients),
            "category_counts": category_counts,
            "availability_counts": availability_counts,
            "methodology_note": (
                "Data compiled from Re.juve Indonesia's official website (rejuve.co.id), verified delivery partner "
                "catalogs (GoFood, GrabFood, Tokopedia, Shopee, Halodoc), national media launch coverage, and "
                "nutrition-label databases. Each menu explicitly separates verified official Re.juve product claims "
                "from ingredient-based nutritional context. Benefit scores (0–5) are evidence-based analytical "
                "ratings derived from official product positioning and ingredient composition for visual comparison."
            ),
            "verified_calories_count": sum(1 for x in translated_menus if x["calories_250ml"] is not None),
        },
        "categories": CATEGORY_ORDER,
        "benefit_pillars": pillar_summary,
        "category_benefit_averages": category_benefit_averages,
        "top_ingredients": top_ingredients,
        "menus": translated_menus,
    }

    OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    validate_output(src, output)


def validate_output(src: dict, out: dict):
    errors = []

    # 1. Core counts
    if len(out["menus"]) != 76:
        errors.append(f"Expected 76 menus, got {len(out['menus'])}")
    if len(out["categories"]) != 7:
        errors.append(f"Expected 7 categories, got {len(out['categories'])}")
    if len(out["benefit_pillars"]) != 8:
        errors.append(f"Expected 8 benefit pillars, got {len(out['benefit_pillars'])}")
    if out["metadata"]["unique_ingredients_tracked"] != 48:
        errors.append(f"Expected 48 tracked ingredients, got {out['metadata']['unique_ingredients_tracked']}")

    # 2. Verify numeric parity with Indonesian source
    for p_id, p_en in zip(src["benefit_pillars"], out["benefit_pillars"]):
        for fld in ("strong_count", "primary_count", "avg_score", "top_menu_ids"):
            if p_id[fld] != p_en[fld]:
                errors.append(f"Pillar {p_en['key']} mismatch on {fld}: {p_en[fld]} vs {p_id[fld]}")

    for cat in CATEGORY_ORDER:
        for pk_id, pk_en in PILLAR_MAP.items():
            v_id = src["category_benefit_averages"][cat][pk_id]
            v_en = out["category_benefit_averages"][cat][pk_en]
            if v_id != v_en:
                errors.append(f"Category avg mismatch {cat}/{pk_en}: {v_en} vs {v_id}")

    # 3. Check keys, nulls, banned characters, buzzwords, Indonesian leaks
    required_menu_keys = {
        "id", "name", "category", "subline", "availability_status", "ingredients",
        "key_nutrients", "benefit_summary", "official_claim", "ingredient_notes",
        "benefit_tags", "benefit_scores", "sizes_ml", "calories_250ml", "taste_profile",
        "drink_color", "sources", "canonical_ingredients", "is_plant_based",
        "has_spices", "is_high_protein", "top_benefit", "total_benefit_score",
    }
    nullable_keys = {"official_claim", "sizes_ml", "calories_250ml"}

    for m in out["menus"]:
        if set(m.keys()) != required_menu_keys:
            errors.append(f"Menu {m['id']} key mismatch: {set(m.keys()) ^ required_menu_keys}")
        for k, v in m.items():
            if v is None and k not in nullable_keys:
                errors.append(f"Unexpected null in {m['id']}.{k}")
            if isinstance(v, str) and not v.strip():
                errors.append(f"Empty string in {m['id']}.{k}")
            if isinstance(v, list) and len(v) == 0:
                errors.append(f"Empty list in {m['id']}.{k}")

    raw_text = OUT_PATH.read_text(encoding="utf-8")

    if "·" in raw_text:
        errors.append("Found banned middle dot (·) in output JSON")

    # Check buzzwords
    low_text = raw_text.lower()
    for bw in BANNED_BUZZWORDS:
        if re.search(rf"\b{re.escape(bw)}\b", low_text):
            errors.append(f"Found banned buzzword: {bw}")

    # Check Indonesian leaks across all text fields (excluding SKU names and URLs/sources)
    text_fields = [out["metadata"]["methodology_note"]]
    for p in out["benefit_pillars"]:
        text_fields.extend([p["key"], p["short"], p["description"]])
    for ti in out["top_ingredients"]:
        text_fields.append(ti["name"])
    for m in out["menus"]:
        text_fields.extend([
            m["subline"],
            m["availability_status"],
            m["benefit_summary"],
            m["official_claim"] or "",
            m["ingredient_notes"],
            m["taste_profile"],
            *m["ingredients"],
            *m["key_nutrients"],
            *m["canonical_ingredients"],
        ])

    joined_prose = "\n".join(text_fields).lower()
    leak_pattern = re.compile(r"\b(" + "|".join(re.escape(w) for w in INDONESIAN_LEAK_WORDS) + r")\b")
    leaks = sorted(set(leak_pattern.findall(joined_prose)))
    if leaks:
        errors.append(f"Potential Indonesian words found in English fields: {leaks}")

    # Check for Indonesian decimal commas like 19,95 or 99,5
    if re.search(r"\d,\d", joined_prose):
        errors.append(f"Found Indonesian decimal comma in text: {re.findall(r'\d+,\d+', joined_prose)}")

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)

    print("VALIDATION PASSED 100%!")
    print(f"Wrote: {OUT_PATH}")
    print(f"Menus: {len(out['menus'])} | Categories: {len(out['categories'])} | Pillars: {len(out['benefit_pillars'])} | Tracked ingredients: {out['metadata']['unique_ingredients_tracked']}")
    print("Availability counts:", json.dumps(out["metadata"]["availability_counts"]))
    print("Category counts:", json.dumps(out["metadata"]["category_counts"]))
    print("Top 10 ingredients:", [(x["name"], x["menu_count"]) for x in out["top_ingredients"][:10]])


if __name__ == "__main__":
    translate_and_build()
