import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/miq/public-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/for-students")({
  head: () =>
    metadata(
      "For students",
      "Join your class, submit assignments, and view teacher-approved feedback.",
    ),
  component: () => <PublicPage kind="for-students" />,
});
