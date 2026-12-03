import { createFileRoute } from "@tanstack/react-router";
import { StudentAssignment } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/assignments/$id/")({
  head: () => metadata("Student assignment", "Save your response and submit your assignment."),
  component: () => <StudentAssignment id={Route.useParams().id} />,
});
