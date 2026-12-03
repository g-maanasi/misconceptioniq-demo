import { z } from "zod";
import type { AnalysisResult, Evidence, QuestionIn, SubmissionIn } from "@/lib/engine/analyze";
import { classify, solutionSteps } from "@/lib/engine/math";

/**
 * Optional server-side AI layer. It may only:
 *  1. describe answers the deterministic checker could not classify ("unmatched"), and
 *  2. reword feedback drafts.
 * It can never change correctness, invent students, or add numbers that are not in the question, answer or key.
 * If AI_API_KEY is not set, or output fails validation, the deterministic result is used and labelled as such.
 */

export const AiOutput = z.object({
  observations: z
    .array(
      z.object({
        studentId: z.string(),
        position: z.number().int().min(0),
        pattern: z.string().min(3).max(240),
        evidenceQuote: z.string().min(1).max(200),
        confidence: z.enum(["low", "medium", "high"]),
      }),
    )
    .max(200),
  feedback: z
    .array(
      z.object({
        studentId: z.string(),
        body: z.string().min(10).max(800),
        nextStep: z.string().min(5).max(240),
      }),
    )
    .max(200),
});
export type AiOutputT = z.infer<typeof AiOutput>;

export type AiConfig = { provider: string; apiKey: string; model: string };
export function aiConfig(env = process.env): AiConfig | null {
  if (!env["AI_API_KEY"] || !env["AI_MODEL"]) return null;
  return {
    provider: env["AI_PROVIDER"] || "anthropic",
    apiKey: env["AI_API_KEY"],
    model: env["AI_MODEL"],
  };
}

const numbers = (s: string) => (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

/** Validates AI output against the evidence. Returns accepted items and a list of rejections (kept for audit). */
export function validateAi(
  raw: unknown,
  questions: QuestionIn[],
  subs: SubmissionIn[],
  base: AnalysisResult,
  drafts: Map<string, Evidence>,
) {
  const parsed = AiOutput.safeParse(raw);
  if (!parsed.success)
    return {
      ok: false as const,
      reason: "schema",
      observations: [],
      feedback: [],
      rejected: [parsed.error.message],
    };
  const rejected: string[] = [];
  const byId = new Map(subs.map((s) => [s.studentId, s]));
  const unmatched = new Set(
    base.insufficient
      .filter((e) => e.kind === "unmatched")
      .map((e) => `${e.studentId}:${e.position}`),
  );
  const observations = parsed.data.observations.filter((o) => {
    const s = byId.get(o.studentId);
    const q = questions.find((x) => x.position === o.position);
    if (!s || !q) {
      rejected.push(`unknown student/question ${o.studentId}:${o.position}`);
      return false;
    }
    if (!unmatched.has(`${o.studentId}:${o.position}`)) {
      rejected.push(`not an unclassified response ${o.studentId}:${o.position}`);
      return false;
    }
    const ans = s.answers[o.position] ?? "",
      work = s.work[o.position] ?? "";
    if (q.type === "math" && classify(q.prompt, q.answerKey, ans, work).kind === "correct") {
      rejected.push(`AI flagged a verified-correct answer ${o.studentId}:${o.position}`);
      return false;
    }
    if (!(ans + " " + work).toLowerCase().includes(o.evidenceQuote.toLowerCase().trim())) {
      rejected.push(`evidence quote not found in student work ${o.studentId}:${o.position}`);
      return false;
    }
    if (
      /\b(thinks|believes|feels|assumed|was thinking|confused|lazy|careless)\b/i.test(o.pattern)
    ) {
      rejected.push(`claims a mental state ${o.studentId}:${o.position}`);
      return false;
    }
    return true;
  });
  const feedback = parsed.data.feedback.filter((f) => {
    const ev = drafts.get(f.studentId);
    if (!ev) {
      rejected.push(`feedback for a student without evidence ${f.studentId}`);
      return false;
    }
    const allowed = new Set([
      ...numbers(ev.question),
      ...numbers(ev.answer),
      ...numbers(ev.answerKey ?? ""),
      ...numbers(ev.description),
      ...numbers((solutionSteps(ev.question) ?? []).join(" ")),
    ]);
    const extra = numbers(f.body + " " + f.nextStep).filter((n) => !allowed.has(n));
    if (extra.length) {
      rejected.push(
        `feedback introduces numbers not in the evidence (${extra.join(", ")}) for ${f.studentId}`,
      );
      return false;
    }
    return true;
  });
  return { ok: true as const, reason: null, observations, feedback, rejected };
}

type Fetch = typeof fetch;
/** Calls the provider with a JSON-only contract. Student names are never sent; ids are opaque. */
export async function callProvider(
  cfg: AiConfig,
  payload: unknown,
  f: Fetch = fetch,
): Promise<unknown> {
  if (cfg.provider !== "anthropic") throw new Error(`Unsupported AI_PROVIDER ${cfg.provider}`);
  const res = await f("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": cfg.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 2000,
      temperature: 0,
      system:
        "You assist a Grades 6-12 math teacher. Describe only what is observable in the written work. Never guess what a student thought or felt. Return only JSON matching the schema: {observations:[{studentId,position,pattern,evidenceQuote,confidence}],feedback:[{studentId,body,nextStep}]}. evidenceQuote must be copied exactly from the student's answer or work. Feedback must be encouraging, name the exact step, and give one next step. Do not add numbers that are not in the question, answer or answer key.",
      messages: [{ role: "user", content: JSON.stringify(payload) }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`AI provider error ${res.status}`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = data.content?.find((c) => c.type === "text")?.text ?? "";
  return JSON.parse(text.replace(/^```json\s*|```$/g, ""));
}
