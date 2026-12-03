import { createFileRoute } from "@tanstack/react-router";
import { AssignmentPage } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/assessments/$id")({
  head: () =>
    metadata(
      "Assignment review",
      "Review responses, patterns, draft feedback, and a focused reteach.",
    ),
  component: () => <AssignmentPage id={Route.useParams().id} />,
});
