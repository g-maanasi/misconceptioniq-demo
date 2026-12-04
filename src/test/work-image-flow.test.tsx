import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkImageGrading } from "@/components/miq/work-image-grading";
import { VideoRecommendations } from "@/components/miq/lesson-videos";
import type { Workspace } from "@/lib/app.functions";
import type { Assignment } from "@/lib/miq";
import { genericVideoQuery, skills, type Skill } from "@/lib/work-review";
import { searchVideos } from "@/lib/work-review.server";

const calls = vi.hoisted(() => ({
  prepare: vi.fn(),
  transcribe: vi.fn(),
  save: vi.fn(),
  list: vi.fn(),
  upload: vi.fn(),
  find: vi.fn(),
  add: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ upload: calls.upload }) } },
}));
vi.mock("@/lib/work-review.functions", () => ({
  prepareWorkImage: calls.prepare,
  transcribeWorkImage: calls.transcribe,
  saveWorkGrade: calls.save,
  getWorkImages: calls.list,
  getLessonVideos: calls.find,
  addLessonVideo: calls.add,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  {
    subject: "Math",
    grade: 7,
    objective: "Solve linear equations",
    question: { position: 0, type: "math", prompt: "-2(x + 3) = 8", answerKey: "x = -7" },
    raw: "-2x + [illegible] = 8\nx = -2.5",
    corrected: "-2x + 3 = 8\nx = -2.5",
    skill: "negative_distribution",
    title: "Distributing a negative factor to every term",
  },
  {
    subject: "English Language Arts",
    grade: 10,
    objective: "Analyze character motivation",
    question: {
      position: 0,
      type: "explain",
      prompt: "Explain why the speaker leaves.",
      answerKey: null,
      rubric: ["Explain how the quotation supports the claim."],
    },
    raw: "The charecter is nervous. “I [illegible] stay.”",
    corrected: "The charecter is nervous. “I cannot stay.”",
    feedback: "Explain why the quotation shows that the speaker is nervous.",
    skill: "textual_evidence",
    title: "Explaining how textual evidence supports a claim",
  },
] as const)("reviews $subject work and finds a matching lesson video", async (sample) => {
  const assignment = {
    id: "assignment",
    classroom_id: "class",
    title: "Practice",
    subject: sample.subject,
    grade: sample.grade,
    status: "published",
    skill: sample.objective,
    responses: [],
    questions: [
      {
        ...sample.question,
        ...("rubric" in sample.question ? { rubric: [...sample.question.rubric] } : {}),
      },
    ],
  } as Assignment;
  const workspace = {
    assessments: [{ id: assignment.id, subject: sample.subject, title: assignment.title }],
    members: [{ classroom_id: "class", student_id: "student" }],
    profiles: [{ id: "student", full_name: "Student" }],
    clusters: [{ id: "pattern", run_id: "run", title: sample.title }],
    runs: [{ id: "run", assessment_id: assignment.id }],
    lessons: [{ id: "lesson", subject: sample.subject, title: "Practice lesson" }],
  } as unknown as Workspace;
  calls.prepare.mockResolvedValue({ id: "image", storage_path: "teacher/work.png" });
  calls.upload.mockResolvedValue({ error: null });
  calls.transcribe.mockResolvedValue({ text: sample.raw });
  calls.save.mockResolvedValue({ feedbackId: "feedback" });
  calls.list.mockResolvedValue([]);
  calls.add.mockResolvedValue({ ok: true });
  vi.stubEnv("YOUTUBE_API_KEY", "test-key");
  vi.stubEnv("FIRECRAWL_API_KEY", "");
  const fetchMock = vi.fn(async (url: URL) => {
    if (url.hostname === "youtube.googleapis.com") {
      return Response.json({
        items: [
          {
            id: { videoId: "abcdefghijk" },
            snippet: { title: sample.title, description: sample.title },
          },
        ],
      });
    }
    return Response.json({ title: sample.title, author_name: "Example educator" });
  });
  vi.stubGlobal("fetch", fetchMock);
  calls.find.mockImplementation(async () => {
    const skill = calls.save.mock.calls[0]?.[0].data.skill as Skill;
    const query = genericVideoQuery(sample.subject, sample.grade, skill, sample.objective);
    return { query, videos: await searchVideos(query, skills[skill]), error: null };
  });

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <WorkImageGrading assignment={assignment} workspace={workspace} />
      <VideoRecommendations clusterId="pattern" workspace={workspace} />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Upload image" }));
  fireEvent.change(screen.getByLabelText("Student work image"), {
    target: { files: [new File(["test image bytes"], "response.png", { type: "image/png" })] },
  });
  await screen.findByRole("img", { name: "Student work preview" });
  fireEvent.click(screen.getByRole("button", { name: "Transcribe image" }));
  await screen.findByText(/Some writing is unclear/);
  expect(screen.getByLabelText("Editable transcription")).toHaveValue(sample.raw);
  fireEvent.change(screen.getByLabelText("Editable transcription"), {
    target: { value: sample.corrected },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  if ("feedback" in sample) {
    fireEvent.change(screen.getByLabelText("Feedback"), { target: { value: sample.feedback } });
    fireEvent.change(screen.getByLabelText("Misconception tag"), {
      target: { value: sample.skill },
    });
  } else {
    fireEvent.click(screen.getByRole("button", { name: "Check equation steps" }));
    expect((screen.getByLabelText("Feedback") as HTMLTextAreaElement).value).toContain(
      "only to the first term",
    );
  }
  fireEvent.click(screen.getByRole("button", { name: "Grade response" }));
  await screen.findByText("Feedback saved · private");
  expect(calls.save).toHaveBeenCalledWith({
    data: expect.objectContaining({
      imageId: "image",
      text: sample.corrected,
      skill: sample.skill,
    }),
  });

  fireEvent.click(screen.getByRole("button", { name: "Find videos" }));
  await screen.findByText("Example educator");
  expect(fetchMock.mock.calls[0]?.[0].searchParams.get("q")).toContain(sample.title);
  expect(fetchMock.mock.calls[0]?.[0].searchParams.get("q")).not.toContain(sample.corrected);
  fireEvent.click(screen.getByRole("button", { name: "Preview video" }));
  expect(screen.getByTitle(sample.title)).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  );
  fireEvent.change(screen.getByLabelText(`Mini lesson for ${sample.title}`), {
    target: { value: "lesson" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add to mini lesson" }));
  await waitFor(() =>
    expect(calls.add).toHaveBeenCalledWith({
      data: { clusterId: "pattern", lessonId: "lesson", videoId: "abcdefghijk" },
    }),
  );
});
