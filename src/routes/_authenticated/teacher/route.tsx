import {createFileRoute} from '@tanstack/react-router';
import {workspaceQuery} from '@/lib/queries';
import {WorkspaceLayout} from '@/components/miq/workspace-layout';
export const Route=createFileRoute('/_authenticated/teacher')({loader:({context})=>context.queryClient.ensureQueryData(workspaceQuery),component:()=> <WorkspaceLayout student={false}/>});
