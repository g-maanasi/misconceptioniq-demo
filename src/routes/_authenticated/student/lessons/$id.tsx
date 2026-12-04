import { createFileRoute } from "@tanstack/react-router";
import { StudentLesson } from "@/components/miq/student-pages";
import { metadata } from "@/lib/miq";
import { SavedLessonVideos } from "@/components/miq/lesson-videos";
export const Route = createFileRoute("/_authenticated/student/lessons/$id")({
  head: () =>
    metadata("Assigned mini-lesson", "Practice a focused next step assigned by your teacher."),
  component: () => <><StudentLesson id={Route.useParams().id} /><SavedLessonVideos lessonId={Route.useParams().id} /></>,
});
