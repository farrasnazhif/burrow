"use client";

import { useRouter } from "next/navigation";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";
import { HabitsPage } from "@/presentation/features/habits/HabitsPage";

// Opened directly (refresh or shared link): show the dialog over the habits list.
export default function PlantHabitPage() {
  const router = useRouter();
  return (
    <>
      <HabitsPage />
      <HabitDialog onClose={() => router.push("/habits")} />
    </>
  );
}
