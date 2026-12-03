import { createFileRoute } from "@tanstack/react-router";
import { StudentFeedback } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/feedback")({
  head: () => metadata("My feedback", "View only feedback your teacher approved and shared."),
  component: () => <StudentFeedback />,
});
