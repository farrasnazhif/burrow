"use client";

import { useParams } from "next/navigation";
import { ProfilePage } from "@/presentation/features/neighbors/ProfilePage";

export default function Page() {
  const { username } = useParams<{ username: string }>();
  return <ProfilePage username={decodeURIComponent(username)} />;
}
