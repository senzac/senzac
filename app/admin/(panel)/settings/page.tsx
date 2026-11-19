import { connection } from "next/server";
import { getSiteSettings } from "@/lib/site-data";
import SettingsForm from "./SettingsForm";

export default async function SettingsPage() {
  await connection();
  const settings = await getSiteSettings();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Website settings</h1>
      <SettingsForm settings={settings} />
    </div>
  );
}