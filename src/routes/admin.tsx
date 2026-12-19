import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";

export const Route = createFileRoute("/admin")({
  component: () => (
    <AppShell role="librarian">
      <Outlet />
    </AppShell>
  ),
});
