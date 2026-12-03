import { createFileRoute } from "@tanstack/react-router";
import { StudentGaps } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/learning-gaps")({
  head: () => metadata("My learning goals", "Learning goals shared by your teacher."),
  component: () => <StudentGaps />,
});
