import { getMarketing } from "@/lib/marketing";
import TrackingScripts from "@/components/TrackingScripts";

export default async function Tracking() {
  const m = await getMarketing();
  return <TrackingScripts {...m} />;
}