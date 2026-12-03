import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/miq/auth";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/auth/callback")({
  head: () =>
    metadata("Verify email", "Secure access to your MisconceptionIQ teacher or student workspace."),
  component: () => <AuthPage mode="callback" />,
});
