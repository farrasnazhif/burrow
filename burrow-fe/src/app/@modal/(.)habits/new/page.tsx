"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/application/auth/hooks";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";

// Intercepted /habits/new: the dialog opens over whatever page you were on; closing goes back to it.
export default function PlantHabitModal() {
  const router = useRouter();
  const { data: user } = useSession();
  if (!user) return null; // outside AppShell now: only show the dialog to a signed-in user
  return <HabitDialog onClose={() => router.back()} />;
}
