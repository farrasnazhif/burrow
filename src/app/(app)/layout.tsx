import { AppShell } from "@/presentation/components/layout/AppShell";

// `modal` is the @modal parallel route: the Plant / Edit dialog opened on top of the current page.
export default function AppLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <AppShell>
      {children}
      {modal}
    </AppShell>
  );
}
