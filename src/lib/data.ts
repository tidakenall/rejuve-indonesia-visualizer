import fs from "node:fs";
import path from "node:path";
import type { MenuImageAsset, RejuveDataset } from "./types";

let cachedDataset: RejuveDataset | null = null;

export function loadRejuveDataset(): RejuveDataset {
  if (cachedDataset) return cachedDataset;

  const root = process.cwd();
  const dataPath = path.join(root, "data", "rejuve_menu_verified_en.json");
  const manifestPath = path.join(root, "data", "rejuve_images_manifest.json");

  const dataset = JSON.parse(fs.readFileSync(dataPath, "utf-8")) as RejuveDataset;
  const manifest: Record<string, MenuImageAsset> = fs.existsSync(manifestPath)
    ? (JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<string, MenuImageAsset>)
    : {};

  const menus = dataset.menus.map((m) => ({
    ...m,
    image: manifest[m.id] ?? null,
  }));

  cachedDataset = {
    ...dataset,
    metadata: {
      ...dataset.metadata,
      photos_downloaded: menus.filter((m) => Boolean(m.image)).length,
    },
    menus,
  };

  return cachedDataset;
}
