"use client";

import { useParams } from "next/navigation";
import { HabitDetailPage } from "@/presentation/features/habit-detail/HabitDetailPage";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <HabitDetailPage id={id} />;
}
