import { createFileRoute } from "@tanstack/react-router";
import { Insights } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/misconceptions/$id")({
  head: () => metadata("Pattern review", "Review supporting evidence and decide the next step."),
  component: () => <Insights id={Route.useParams().id} />,
});
