import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { demoQuery } from "@/lib/queries";
import { metadata } from "@/lib/miq";
import { PortalShell } from "@/components/miq/portal-shell";
import { AssignmentReview } from "@/components/miq/assignment-review";
export const Route = createFileRoute("/demo/$subject")({
  head: ({ params }) =>
    metadata(
      params.subject === "ela" ? "Grade 10 ELA demo" : "Grade 7 Math demo",
      "Review fictional student responses, evidence-backed feedback, and a suggested reteach in the teacher workflow.",
    ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(demoQuery(params.subject)),
  component: Demo,
});
function Demo() {
  const { subject } = Route.useParams();
  const { data } = useSuspenseQuery(demoQuery(subject));
  return (
    <PortalShell demo>
      <AssignmentReview key={subject} assignment={data} />
    </PortalShell>
  );
}
