import { createFileRoute } from "@tanstack/react-router";
import { StudentProgress } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/progress")({
  head: () => metadata("My progress", "Assignment and mini-lesson completion activity."),
  component: () => <StudentProgress />,
});
