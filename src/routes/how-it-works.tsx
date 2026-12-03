import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/miq/public-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/how-it-works")({
  head: () =>
    metadata(
      "How it works",
      "Create Math and ELA assignments, review evidence, and approve a focused next step.",
    ),
  component: () => <PublicPage kind="how-it-works" />,
});
