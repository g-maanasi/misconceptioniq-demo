import {createFileRoute} from '@tanstack/react-router';
import {workspaceQuery} from '@/lib/queries';
import {WorkspaceLayout} from '@/components/miq/workspace-layout';
export const Route=createFileRoute('/_authenticated/student')({loader:({context})=>context.queryClient.ensureQueryData(workspaceQuery),component:()=> <WorkspaceLayout student={true}/>});
