import { createFileRoute } from "@tanstack/react-router";
import { Classrooms } from "@/components/miq/workspace-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/_authenticated/teacher/classrooms/")({
  head: () =>
    metadata("Classrooms", "Manage your Math and ELA classrooms and student invitations."),
  component: () => <Classrooms />,
});
