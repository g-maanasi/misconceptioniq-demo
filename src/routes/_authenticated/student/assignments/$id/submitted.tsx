import { createFileRoute } from "@tanstack/react-router";
import { StudentAssignment } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/student/assignments/$id/submitted")({
  head: () =>
    metadata(
      "Submitted assignment",
      "Review your submitted work while your teacher prepares feedback.",
    ),
  component: () => <StudentAssignment id={Route.useParams().id} submittedPage />,
});
