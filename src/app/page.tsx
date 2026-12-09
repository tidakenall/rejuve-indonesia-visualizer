import { loadRejuveDataset } from "@/lib/data";
import { RejuveExplorer } from "@/components/RejuveExplorer";

export default function HomePage() {
  const dataset = loadRejuveDataset();
  return <RejuveExplorer dataset={dataset} />;
}
