import { z } from "zod";
import { analyzeDeterministic, draftsFor } from "./engine/analyze";
import { parseEquation } from "./engine/math";
import type { Question } from "./miq";
export const skills = {
  inverse_operations: "Solving two-step equations with inverse operations",
  negative_distribution: "Distributing a negative factor to every term",
  distributive_property: "Applying the distributive property to every term",
  isolating_variable: "Isolating the variable in an equation",
  variables_both_sides: "Solving equations with variables on both sides",
  combining_like_terms: "Combining like terms in algebra",
  sign_errors: "Working with signed numbers in equations",
  textual_evidence: "Explaining how textual evidence supports a claim",
  missing_evidence: "Choosing textual evidence to support a claim",
  missing_claim: "Writing a claim for literary analysis",
  claim_evidence_reasoning: "Connecting claims, textual evidence and reasoning",
  fractions: "Solving equations with fractions",
  teacher_review: "Reviewing written responses against a rubric",
} as const;
export const skillSchema = z.enum(
  Object.keys(skills) as [keyof typeof skills, ...(keyof typeof skills)[]],
);
export type Skill = z.infer<typeof skillSchema>;
export const videoSchema = z.object({
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string().min(1).max(500),
  channel: z.string().min(1).max(300),
  explanation: z.string().max(1000),
});
export type LessonVideo = z.infer<typeof videoSchema>;
export const confirmedTextSchema = z
  .string()
  .min(1)
  .max(24000)
  .refine(
    (t) => t.trim().length > 0 && !/\[illegible\]/i.test(t),
    "Review unclear transcription before grading.",
  );
export function imageError(type: string, size: number) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(type))
    return "Choose a JPG, PNG, or WebP image.";
  if (size === 0 || size > 10 * 1024 * 1024) return "Choose a nonempty image below 10 MB.";
  return "";
}
export function youtubeId(raw: string) {
  try {
    const u = new URL(raw);
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(u.hostname))
      return null;
    const id =
      u.hostname === "youtu.be"
        ? u.pathname.slice(1)
        : u.pathname === "/watch"
          ? u.searchParams.get("v")
          : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
export function misconceptionSkill(family: string, kind?: string, prompt?: string): Skill | null {
  if (kind === "missing_reasoning") return "textual_evidence";
  if (kind === "missing_evidence") return "missing_evidence";
  if (kind === "missing_claim") return "missing_claim";
  if (family === "distributive_property" && (parseEquation(prompt ?? "")?.factor ?? 0) < 0) {
    return "negative_distribution";
  }
  return skillSchema.safeParse(family).data ?? null;
}

// Convert locally to fixed curriculum vocabulary before making any external request.
function objectiveTopic(objective: string, english: boolean) {
  if (english) {
    if (/\bcharacter\b/i.test(objective)) return "character analysis";
    if (/\btheme\b/i.test(objective)) return "literary theme";
    if (/\bargument/i.test(objective)) return "argument writing";
  } else {
    if (/\binequalit/i.test(objective)) return "linear inequalities";
    if (/\bequations?\b/i.test(objective)) return "linear equations";
    if (/\bexpressions?\b/i.test(objective)) return "algebraic expressions";
  }
  return "";
}

export function genericVideoQuery(
  subject: string,
  grade: number | null,
  family: string,
  objective = "",
) {
  const english = subject === "English Language Arts";
  const skill = misconceptionSkill(family);
  const topic = skill
    ? skills[skill]
    : english
      ? skills.textual_evidence
      : skills.inverse_operations;
  const level =
    Number.isInteger(grade) && grade !== null && grade >= 6 && grade <= 12
      ? `grade ${grade}`
      : "secondary school";
  const context = objectiveTopic(objective, english);
  return `${english ? "English language arts" : "Math"} ${level} ${topic} lesson${context ? ` ${context}` : ""}`;
}

export function suggestWorkFeedback(q: Question, text: string) {
  if (q.type !== "math") return null;
  const final = text.trim().split("\n").filter(Boolean).at(-1) ?? text;
  const questions = [{ ...q, position: 0 }];
  const submissions = [
    {
      submissionId: "review",
      studentId: "review",
      studentName: "Student",
      answers: [final],
      work: [text],
      marks: [],
    },
  ];
  const result = analyzeDeterministic(questions, submissions);
  const draft = draftsFor(questions, submissions, result).get("review");
  return draft
    ? {
        body: draft.body,
        nextStep: draft.nextStep,
        skill:
          misconceptionSkill(draft.evidence.tag, draft.evidence.kind, q.prompt) ??
          ("teacher_review" as const),
      }
    : null;
}
