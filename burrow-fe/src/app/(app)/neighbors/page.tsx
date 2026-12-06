import type { Metadata } from "next";
import { NeighborsPage } from "@/presentation/features/neighbors/NeighborsPage";

export const metadata: Metadata = { title: "Neighbors · Burrow" };

export default function Page() {
  return <NeighborsPage />;
}
