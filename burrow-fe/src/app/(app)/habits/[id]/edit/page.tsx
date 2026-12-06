"use client";

import { useParams, useRouter } from "next/navigation";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";
import { HabitsPage } from "@/presentation/features/habits/HabitsPage";

export default function EditHabitPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <HabitsPage />
      <HabitDialog habitId={id} onClose={() => router.push("/habits")} />
    </>
  );
}
