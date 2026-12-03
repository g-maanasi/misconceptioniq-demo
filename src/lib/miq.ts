import { z } from "zod";
import { analyzeDeterministic, draftFeedback } from "./engine/analyze";
export type Subject = "Math" | "English Language Arts" | "Mathematics";
export type Response = {
  id: string;
  name: string;
  answer: string;
  work: string;
  answers?: string[];
  works?: string[];
};
export type Question = {
  position: number;
  type: "math" | "mc" | "short" | "explain";
  prompt: string;
  answerKey: string | null;
  passage?: string;
  rubric?: string[];
  options?: string[];
};
export type Assignment = {
  id: string;
  title: string;
  subject: Subject;
  grade: number | null;
  skill: string;
  status: string;
  classroom_id?: string;
  instructions?: string;
  questions: Question[];
  responses: Response[];
  demo?: boolean;
};
export type Pattern = {
  family: string;
  title: string;
  insight: string;
  rationale: string;
  members: { studentId: string; evidence: unknown[] }[];
};
export type Draft = {
  studentId: string;
  name: string;
  body: string;
  nextStep: string;
  status: string;
  released: boolean;
  id?: string;
  clusterId?: string;
};
export type Insight = {
  engine: string;
  review: number;
  correct: number;
  patterns: Pattern[];
  drafts: Draft[];
  reteach: string;
  note: string;
};
export const assignmentSchema = z.object({
  title: z.string().min(2).max(160),
  subject: z.enum(["Math", "English Language Arts"]),
  grade: z.number().int().min(6).max(12),
  skill: z.string().min(2).max(160),
  classroomId: z.string().uuid(),
  instructions: z.string().max(12000),
  questions: z
    .array(
      z.object({
        position: z.number().int().min(0),
        type: z.enum(["math", "mc", "short", "explain"]),
        prompt: z.string().min(1).max(12000),
        answerKey: z.string().nullable(),
        passage: z.string().max(24000),
        rubric: z.array(z.string().min(1).max(300)),
        options: z.array(z.string().max(500)),
      }),
    )
    .min(1)
    .max(30),
});
export function canStudentSeeFeedback(status: string, released: boolean) {
  return status === "approved" && released;
}
export function gradeLabel(grade: number | null | undefined) {
  return grade == null ? "Grade unspecified" : `Grade ${grade}`;
}
export function analyzeAssignment(a: Assignment): Insight {
  if (a.subject !== "English Language Arts") {
    const result = analyzeDeterministic(
      a.questions,
      a.responses.map((s) => ({
        submissionId: s.id,
        studentId: s.id,
        studentName: s.name,
        answers: s.answers ?? [s.answer],
        work: s.works ?? [s.work],
        marks: [],
      })),
    );
    const drafts: Draft[] = [];
    for (const c of result.clusters)
      for (const m of c.members) {
        const ev = m.evidence[0];
        if (ev)
          drafts.push({
            studentId: m.studentId,
            name: a.responses.find((s) => s.id === m.studentId)?.name ?? "Student",
            ...draftFeedback(ev),
            status: "draft",
            released: false,
          });
      }
    return {
      engine: "Equation checks · rules-v3",
      review:
        result.needsTeacherReview +
        result.insufficient.filter((e) => !e.description.includes("Final answer")).length,
      correct: result.responses - result.incorrect,
      patterns: result.clusters,
      drafts,
      reteach: "Undo, then divide",
      note: "Suggestions are tied to shown steps. Final-only answers remain for teacher review.",
    };
  }
  if (!a.demo || a.id !== "ela")
    return {
      engine: "Teacher review",
      review: a.responses.length,
      correct: 0,
      patterns: [],
      drafts: [],
      reteach: "Connect the evidence to your claim",
      note: "ELA automated analysis is available only for the fictional demo. Review other responses against your rubric; multiple interpretations may be valid.",
    };
  const alex = a.responses.find((s) => s.id === "alex");
  const emma = a.responses.find((s) => s.id === "emma");
  const drafts: Draft[] = [];
  if (alex)
    drafts.push({
      studentId: "alex",
      name: alex.name,
      body: "Your claim gives a clear interpretation of Mara. Add a specific quotation from the passage, then explain how that detail supports your claim.",
      nextStep: "Choose one detail and connect it to your interpretation.",
      status: "draft",
      released: false,
    });
  if (emma)
    drafts.push({
      studentId: "emma",
      name: emma.name,
      body: "You support your claim with “leaving the gate open.” Explain how these words show Mara’s attitude toward change. A quotation needs a connection to your claim.",
      nextStep: "After the quotation, add: “This suggests… because…”.",
      status: "draft",
      released: false,
    });
  return {
    engine: "Sample analysis",
    review: 1,
    correct: 0,
    patterns: [
      {
        family: "claim_evidence_reasoning",
        title: "Connecting claims, evidence, and reasoning",
        insight: "Two distinct gaps, one focused reteach",
        rationale:
          "Alex’s claim is missing textual evidence. Emma quotes the passage but does not explain the connection. Riley’s alternative reading is plausible and needs teacher review.",
        members: [
          {
            studentId: "alex",
            evidence: [
              { answer: alex?.answer, description: "Missing rubric element: textual evidence." },
            ],
          },
          {
            studentId: "emma",
            evidence: [
              {
                answer: emma?.answer,
                description:
                  "Excerpt: “leaving the gate open.” Missing rubric element: reasoning connecting quotation to claim.",
              },
            ],
          },
        ],
      },
    ],
    drafts,
    reteach: "Connect the evidence to your claim",
    note: "Sample analysis applies only to these fictional responses, not arbitrary ELA writing. No interpretation is marked as the only correct answer.",
  };
}
export function metadata(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | MisconceptionIQ` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | MisconceptionIQ` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
