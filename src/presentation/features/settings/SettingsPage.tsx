"use client";

import { useLogout } from "@/application/auth/hooks";
import { Button } from "@/presentation/components/ui/Button";
import { Card, CardTitle } from "@/presentation/components/ui/Card";

// shortcut: only the Log out part of Settings for now; profile, reminders, privacy and password come in step 12.
export function SettingsPage() {
  const logout = useLogout();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 760 }}>
      <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em" }}>Settings</h1>
      <Card style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <CardTitle>Account</CardTitle>
        <Button variant="secondary" onClick={() => logout.mutate()} disabled={logout.isPending}>Log out</Button>
      </Card>
    </div>
  );
}
