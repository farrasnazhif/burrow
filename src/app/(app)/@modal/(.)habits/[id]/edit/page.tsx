"use client";

import { useParams, useRouter } from "next/navigation";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";

export default function EditHabitModal() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  return <HabitDialog habitId={id} onClose={() => router.back()} />;
}
