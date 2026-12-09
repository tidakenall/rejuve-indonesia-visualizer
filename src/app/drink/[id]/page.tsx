import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadRejuveDataset } from "@/lib/data";
import { DrinkEditorialPage } from "@/components/DrinkEditorialPage";
import type { RejuveMenu } from "@/lib/types";

export function generateStaticParams() {
  const dataset = loadRejuveDataset();
  return dataset.menus.map((m) => ({ id: m.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const dataset = loadRejuveDataset();
  const menu = dataset.menus.find((m) => m.id === id);
  if (!menu) return { title: "Drink not found | the side : rejuve menu lab" };
  return {
    title: `${menu.name} | the side : rejuve menu lab`,
    description: `${menu.benefit_summary} Ingredients: ${menu.ingredients.join(", ")}.`,
  };
}

function findSimilar(target: RejuveMenu, all: RejuveMenu[]): RejuveMenu[] {
  const tSet = new Set(target.canonical_ingredients);
  const keys = Object.keys(target.benefit_scores) as Array<keyof typeof target.benefit_scores>;
  const tVec = keys.map((k) => target.benefit_scores[k] ?? 0);
  const normA = Math.hypot(...tVec) || 1;

  return all
    .filter((m) => m.id !== target.id)
    .map((m) => {
      const mSet = new Set(m.canonical_ingredients);
      const overlap = [...tSet].filter((x) => mSet.has(x)).length;
      const union = new Set([...tSet, ...mSet]).size || 1;
      const jaccard = overlap / union;
      const mVec = keys.map((k) => m.benefit_scores[k] ?? 0);
      const normB = Math.hypot(...mVec) || 1;
      const dot = tVec.reduce((acc, v, i) => acc + v * mVec[i], 0);
      const cosine = dot / (normA * normB);
      const score = jaccard * 0.5 + cosine * 0.5 + (m.image ? 0.08 : 0);
      return { menu: m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.menu);
}

export default async function DrinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dataset = loadRejuveDataset();
  const idx = dataset.menus.findIndex((m) => m.id === id);
  if (idx < 0) notFound();

  const menu = dataset.menus[idx];
  const prevMenu = idx > 0 ? { id: dataset.menus[idx - 1].id, name: dataset.menus[idx - 1].name } : null;
  const nextMenu =
    idx < dataset.menus.length - 1
      ? { id: dataset.menus[idx + 1].id, name: dataset.menus[idx + 1].name }
      : null;

  const similar = findSimilar(menu, dataset.menus);

  return (
    <DrinkEditorialPage
      menu={menu}
      pillars={dataset.benefit_pillars}
      similar={similar}
      prevMenu={prevMenu}
      nextMenu={nextMenu}
      rankIndex={idx + 1}
      totalMenus={dataset.menus.length}
    />
  );
}
