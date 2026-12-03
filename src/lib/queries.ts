import { queryOptions } from "@tanstack/react-query";
import { getWorkspace, getDemo } from "./app.functions";
export const workspaceQuery = queryOptions({
  queryKey: ["workspace"],
  queryFn: () => getWorkspace(),
  staleTime: 10000,
});
export const demoQuery = (subject: string) =>
  queryOptions({
    queryKey: ["demo", subject],
    queryFn: () => getDemo({ data: subject }),
    staleTime: Infinity,
  });
