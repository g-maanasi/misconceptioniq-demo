import {
  analyzeDeterministic,
  draftFeedback,
  type AnalysisResult,
  type Evidence,
  type QuestionIn,
  type SubmissionIn,
} from "@/lib/engine/analyze";
import { aiConfig, callProvider, validateAi } from "./provider.server";

export type Drafts = Map<
  string,
  { evidence: Evidence; body: string; nextStep: string; generatedBy: string }
>;

/** Deterministic first; AI (if configured) may only add descriptions for unclassified answers and reword drafts after validation. */
export async function runAnalysis(
  questions: QuestionIn[],
  subs: SubmissionIn[],
  f: typeof fetch = fetch,
  env = process.env,
) {
  const base = analyzeDeterministic(questions, subs);
  const drafts: Drafts = new Map();
  for (const c of base.clusters)
    for (const m of c.members) {
      const ev = [...m.evidence].sort((a, b) => a.position - b.position)[0];
      if (!ev) continue;
      const d = draftFeedback(ev);
      drafts.set(m.studentId, { evidence: ev, ...d, generatedBy: base.engine });
    }
  const cfg = aiConfig(env);
  const audit: { aiUsed: boolean; rejected: string[]; error: string | null } = {
    aiUsed: false,
    rejected: [],
    error: null,
  };
  if (!cfg) return { result: base, drafts, audit };
  try {
    const payload = {
      questions: questions.map((q) => ({
        position: q.position,
        type: q.type,
        prompt: q.prompt,
        answerKey: q.answerKey,
      })),
      responses: subs.map((s) => ({ studentId: s.studentId, answers: s.answers, work: s.work })), // no names
      unclassified: base.insufficient
        .filter((e) => e.kind === "unmatched")
        .map((e) => ({ studentId: e.studentId, position: e.position })),
      drafts: [...drafts.entries()].map(([studentId, d]) => ({
        studentId,
        error: d.evidence.description,
        question: d.evidence.question,
        answer: d.evidence.answer,
        draft: d.body,
      })),
    };
    const raw = await callProvider(cfg, payload, f);
    const v = validateAi(
      raw,
      questions,
      subs,
      base,
      new Map([...drafts].map(([k, d]) => [k, d.evidence])),
    );
    audit.rejected = v.rejected;
    if (!v.ok) {
      audit.error = "AI output failed schema validation; deterministic result used.";
      return { result: base, drafts, audit };
    }
    const label = `${cfg.provider}:${cfg.model}`;
    const result: AnalysisResult = {
      ...base,
      engine: `rules-v2+${label}`,
      isLiveAi: true,
      insufficient: base.insufficient.map((e) => {
        const o = v.observations.find(
          (x) => x.studentId === e.studentId && x.position === e.position,
        );
        return o
          ? {
              ...e,
              description: `${o.pattern} (AI suggestion, ${o.confidence} confidence; unverified)`,
              source: "ai" as const,
            }
          : e;
      }),
    };
    for (const fb of v.feedback) {
      const d = drafts.get(fb.studentId);
      if (d)
        drafts.set(fb.studentId, {
          ...d,
          body: fb.body,
          nextStep: fb.nextStep,
          generatedBy: label,
        });
    }
    audit.aiUsed = true;
    return { result, drafts, audit };
  } catch (e) {
    audit.error = `AI unavailable (${(e as Error).message}); deterministic result used.`;
    return { result: base, drafts, audit };
  }
}
