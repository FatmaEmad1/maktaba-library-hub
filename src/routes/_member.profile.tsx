import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/app/profile-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_member/profile")({
  head: () => pageHead("Profile", "Your Maktaba account details and settings."),
  component: ProfilePage,
});
