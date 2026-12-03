import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/miq/public-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/terms")({
  head: () => metadata("Terms", "Responsible use and the scope of MisconceptionIQ analysis."),
  component: () => <PublicPage kind="terms" />,
});
