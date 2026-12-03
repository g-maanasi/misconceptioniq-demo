import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/")({
  head: () => metadata("Teacher overview", "Your classrooms, assignments, and pending feedback."),
  component: () => <Overview />,
});
