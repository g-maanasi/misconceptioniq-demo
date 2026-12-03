import { Outlet } from "@tanstack/react-router";
import { useWorkspace } from "./workspace-pages";
import { PortalShell } from "./portal-shell";
import { Onboarding } from "./auth";
import { StudentOverview } from "./student-pages";
export function WorkspaceLayout({ student = false }: { student?: boolean }) {
  const w = useWorkspace();
  if (!w.role) return <Onboarding />;
  if (!student && w.role === "student")
    return (
      <PortalShell student name={w.profile.full_name}>
        <StudentOverview />
      </PortalShell>
    );
  if (student && w.role === "teacher")
    return (
      <PortalShell name={w.profile.full_name}>
        <p className="notice">
          This view is for student accounts. Use your teacher workspace to manage assignments.
        </p>
      </PortalShell>
    );
  return (
    <PortalShell student={student} name={w.profile.full_name}>
      <Outlet />
    </PortalShell>
  );
}
