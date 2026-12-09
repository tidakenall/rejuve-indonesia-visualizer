import { NextRequest, NextResponse } from "next/server";
import { loadRejuveDataset } from "@/lib/data";

/* Next.js App Router Route Handler: filterable JSON endpoint for Re.juve verified catalog.
 * Example: GET /api/menus?category=Cold-Pressed%20Juice&plant=1&q=spinach */
export async function GET(request: NextRequest) {
  const dataset = loadRejuveDataset();
  const { searchParams } = request.nextUrl;

  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const category = searchParams.get("category");
  const plant = searchParams.get("plant") === "1";
  const withPhoto = searchParams.get("photo") === "1";

  const filtered = dataset.menus.filter((m) => {
    if (category && m.category !== category) return false;
    if (plant && !m.is_plant_based) return false;
    if (withPhoto && !m.image) return false;
    if (q) {
      const hay = `${m.name} ${m.category} ${m.ingredients.join(" ")} ${m.benefit_summary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({
    total: filtered.length,
    menus: filtered,
  });
}
