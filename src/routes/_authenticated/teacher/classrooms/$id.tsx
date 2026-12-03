import { createFileRoute } from "@tanstack/react-router";
import { Classrooms } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/classrooms/$id")({
  head: () => metadata("Classroom", "Class assignments, roster, and invitation code."),
  component: () => <Classrooms id={Route.useParams().id} />,
});
