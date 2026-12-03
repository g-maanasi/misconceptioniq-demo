import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/miq/public-pages";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/for-teachers")({
  head: () =>
    metadata("For teachers", "Grades 6–12 Math and ELA insights with teacher-controlled feedback."),
  component: () => <PublicPage kind="for-teachers" />,
});
