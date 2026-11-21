import type { Metadata } from "next";
import { StatsPage } from "@/presentation/features/stats/StatsPage";

export const metadata: Metadata = { title: "Stats · Burrow" };

export default function Page() {
  return <StatsPage />;
}
