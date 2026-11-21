"use client";

import { useRouter } from "next/navigation";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";

// Intercepted /habits/new: the dialog opens over whatever page you were on; closing goes back to it.
export default function PlantHabitModal() {
  const router = useRouter();
  return <HabitDialog onClose={() => router.back()} />;
}
