import { connection } from "next/server";
import { getHomepageLayout } from "@/lib/site-data";
import HomepageManager from "./HomepageManager";

export default async function HomepageAdminPage() {
  await connection();
  const sections = await getHomepageLayout();

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Homepage layout</h1>
      <p className="mb-6 text-sm text-muted">
        Use the arrows to move sections up or down. Untick &quot;Show&quot; to
        hide a section. Put the Hero banner first for the glass header look.
      </p>
      <HomepageManager initial={sections} />
    </div>
  );
}