import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/miq/auth";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/forgot")({
  head: () =>
    metadata(
      "Request password reset",
      "Secure access to your MisconceptionIQ teacher or student workspace.",
    ),
  component: () => <AuthPage mode="forgot" />,
});
