import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/app/profile-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/profile")({
  head: () => pageHead("Librarian profile", "Your librarian account details and app settings."),
  component: ProfilePage,
});
