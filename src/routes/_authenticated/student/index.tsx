import { createFileRoute } from "@tanstack/react-router";
import { StudentOverview } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/")({
  head: () => metadata("My assignments", "Join a class and view published assignments."),
  component: () => <StudentOverview />,
});
