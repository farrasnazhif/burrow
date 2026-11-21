import type { Metadata } from "next";
import { TodayPage } from "@/presentation/features/today/TodayPage";

export const metadata: Metadata = { title: "Today · Burrow" };

export default function Page() {
  return <TodayPage />;
}
