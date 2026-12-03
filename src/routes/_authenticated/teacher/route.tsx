import { createFileRoute } from "@tanstack/react-router";
import { metadata } from "@/lib/miq";
import { workspaceQuery } from "@/lib/queries";
import { WorkspaceLayout } from "@/components/miq/workspace-layout";
export const Route = createFileRoute("/_authenticated/teacher")({
  head: () =>
    metadata("Teacher workspace", "Private MisconceptionIQ teacher assignments and feedback."),
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQuery),
  component: () => <WorkspaceLayout student={false} />,
});
