import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/miq/auth";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/reset")({
  head: () =>
    metadata(
      "Set new password",
      "Secure access to your MisconceptionIQ teacher or student workspace.",
    ),
  component: () => <AuthPage mode="reset" />,
});
