import rawDataset from "../../data/rejuve_menu_verified_en.json";
import rawManifest from "../../data/rejuve_images_manifest.json";
import type { MenuImageAsset, RejuveDataset } from "./types";

let cachedDataset: RejuveDataset | null = null;

export function loadRejuveDataset(): RejuveDataset {
  if (cachedDataset) return cachedDataset;

  const dataset = rawDataset as unknown as RejuveDataset;
  const manifest = rawManifest as unknown as Record<string, MenuImageAsset>;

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
