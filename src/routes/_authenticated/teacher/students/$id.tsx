import { createFileRoute } from "@tanstack/react-router";
import { StudentRecord } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/students/$id")({
  head: () => metadata("Student record", "Review a student’s submitted work and next steps."),
  component: () => <StudentRecord id={Route.useParams().id} />,
});
