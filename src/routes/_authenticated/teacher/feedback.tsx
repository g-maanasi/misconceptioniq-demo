import { createFileRoute } from "@tanstack/react-router";
import { FeedbackPage } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/feedback")({
  head: () =>
    metadata("Draft feedback", "Edit, approve, and share response-specific teacher feedback."),
  component: () => <FeedbackPage />,
});
