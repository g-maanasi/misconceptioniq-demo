import { createFileRoute } from "@tanstack/react-router";
import { Insights } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/misconceptions/")({
  head: () =>
    metadata("Class insights", "Evidence-backed Math and ELA patterns for teacher review."),
  component: () => <Insights />,
});
