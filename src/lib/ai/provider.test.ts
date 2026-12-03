import { it, expect } from "vitest";
import { validateAi } from "./provider.server";
import { runAnalysis } from "./run.server";
import { analyzeDeterministic, type QuestionIn, type SubmissionIn } from "../engine/analyze";
const q: QuestionIn[] = [{ position: 0, type: "math", prompt: "2x + 3 = 11", answerKey: "x = 4" }];
const s: SubmissionIn[] = [
  {
    submissionId: "sa",
    studentId: "alex",
    studentName: "Alex",
    answers: ["x = 7"],
    work: ["2x = 14\nx = 7"],
    marks: [],
  },
  {
    submissionId: "se",
    studentId: "emma",
    studentName: "Emma",
    answers: ["x = 14"],
    work: ["2x = 14\nx = 14"],
    marks: [],
  },
];
it("rejects invalid AI output", () =>
  expect(validateAi({ invalid: true }, q, s, analyzeDeterministic(q, s), new Map()).ok).toBe(
    false,
  ));
it("rejects invented feedback numbers", () => {
  const base = analyzeDeterministic(q, s);
  const evidence = base.clusters[0]?.members[0]?.evidence[0];
  const r = validateAi(
    {
      observations: [],
      feedback: [
        { studentId: "alex", body: "Subtract 99 to reach x = 7.", nextStep: "Practice again." },
      ],
    },
    q,
    s,
    base,
    new Map(evidence ? [["alex", evidence]] : []),
  );
  expect(r.feedback).toHaveLength(0);
  expect(r.rejected.length).toBe(1);
});
it("falls back to deterministic checking without optional AI keys", async () => {
  const r = await runAnalysis(q, s, fetch, {});
  expect(r.result.isLiveAi).toBe(false);
  expect(r.drafts.size).toBe(2);
});
it("preserves optional Anthropic integration with validated rewording", async () => {
  const f = (async () =>
    new Response(
      JSON.stringify({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              observations: [],
              feedback: [
                {
                  studentId: "alex",
                  body: "Subtract 3 first, then divide by 2.",
                  nextStep: "Check the first step.",
                },
              ],
            }),
          },
        ],
      }),
    )) as typeof fetch;
  const r = await runAnalysis(q, s, f, { AI_API_KEY: "test-only", AI_MODEL: "test-model" });
  expect(r.result.isLiveAi).toBe(true);
  expect(r.drafts.get("alex")?.body).toBe("Subtract 3 first, then divide by 2.");
});
