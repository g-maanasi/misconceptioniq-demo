import { createFileRoute } from "@tanstack/react-router";
import { LessonsPage } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/lessons")({
  head: () => metadata("Mini-lessons", "Approve focused reteach lessons tied to student work."),
  component: () => <LessonsPage />,
});
