import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/miq/public-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/privacy")({
  head: () =>
    metadata(
      "Privacy",
      "How MisconceptionIQ protects classroom responses and private draft feedback.",
    ),
  component: () => <PublicPage kind="privacy" />,
});
