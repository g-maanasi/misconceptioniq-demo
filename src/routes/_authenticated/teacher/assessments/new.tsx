import { createFileRoute } from "@tanstack/react-router";
import { AssignmentBuilder } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/assessments/new")({
  head: () => metadata("New assignment", "Create a subject-specific assignment for grades 6–12."),
  component: () => <AssignmentBuilder />,
});
