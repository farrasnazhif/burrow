"use client";

import { useParams, useRouter } from "next/navigation";
import { useSession } from "@/application/auth/hooks";
import { HabitDialog } from "@/presentation/features/habits/HabitDialog";

export default function EditHabitModal() {
  const router = useRouter();
  const { data: user } = useSession();
  if (!user) return null; // outside AppShell now: only show the dialog to a signed-in user
  const { id } = useParams<{ id: string }>();
  return <HabitDialog habitId={id} onClose={() => router.back()} />;
}
