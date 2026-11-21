import type { Metadata } from "next";
import { RegisterForm } from "@/presentation/features/auth/RegisterForm";

export const metadata: Metadata = { title: "Create your burrow · Burrow" };

export default function RegisterPage() {
  return <RegisterForm />;
}
