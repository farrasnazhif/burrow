import type { Metadata } from "next";
import { SettingsPage } from "@/presentation/features/settings/SettingsPage";

export const metadata: Metadata = { title: "Settings · Burrow" };

export default function Page() {
  return <SettingsPage />;
}
