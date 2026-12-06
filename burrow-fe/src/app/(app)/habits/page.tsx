import type { Metadata } from "next";
import { HabitsPage } from "@/presentation/features/habits/HabitsPage";

export const metadata: Metadata = { title: "Your habits · Burrow" };

export default function Page() {
  return <HabitsPage />;
}
