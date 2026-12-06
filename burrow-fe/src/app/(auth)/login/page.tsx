import type { Metadata } from "next";
import { LoginForm } from "@/presentation/features/auth/LoginForm";

export const metadata: Metadata = { title: "Log in · Burrow" };

export default function LoginPage() {
  return <LoginForm />;
}
