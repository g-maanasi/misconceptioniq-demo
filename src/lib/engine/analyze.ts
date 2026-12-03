import { classify, CONCEPTUAL, parseLinear, formatNumber, type ErrorKind } from "./math";

export type QuestionIn = {
  position: number;
  type: "mc" | "short" | "math" | "explain";
  prompt: string;
  answerKey: string | null;
};
export type SubmissionIn = {
  submissionId: string;
  studentId: string;
  studentName: string;
  answers: string[];
  work: string[];
  marks: (boolean | null)[];
};
export type Evidence = {
  submissionId: string;
  position: number;
  question: string;
  answer: string;
  answerKey: string | null;
  kind: ErrorKind;
  description: string;
  source: "deterministic" | "ai";
};
export type ClusterOut = {
  family: "inverse_operations";
  title: string;
  insight: string;
  rationale: string;
  members: { studentId: string; evidence: Evidence[] }[];
};
export type AnalysisResult = {
  engine: string;
  isLiveAi: boolean;
  responses: number;
  incorrect: number;
  needsTeacherReview: number;
  clusters: ClusterOut[];
  individual: { studentId: string; evidence: Evidence[] }[];
  isolated: Evidence[] & { studentId?: string }[];
  insufficient: (Evidence & { studentId: string })[];
  message: string | null;
};

export const INSUFFICIENT = "Insufficient evidence to identify a recurring misconception.";
const KIND_LABEL: Partial<Record<ErrorKind, string>> = {
  no_divide: "coefficient not divided out",
  multiply: "multiplied instead of divided",
  constant_sign: "constant moved with the wrong operation",
  constant_sign_no_divide: "wrong operation on the constant and no division",
};

/** Deterministic analysis. Objective items are verified arithmetically; short and written answers are only counted for teacher review. */
export function analyzeDeterministic(
  questions: QuestionIn[],
  subs: SubmissionIn[],
): AnalysisResult {
  const byStudent = new Map<string, Evidence[]>();
  const isolated: (Evidence & { studentId: string })[] = [];
  const insufficient: (Evidence & { studentId: string })[] = [];
  let responses = 0,
    incorrect = 0,
    needsTeacherReview = 0;
  for (const s of subs) {
    for (const q of questions) {
      const ans = (s.answers[q.position] ?? "").trim();
      if (!ans) continue;
      responses++;
      const mark = s.marks[q.position];
      if (mark === true) continue;
      if (q.type === "short" || q.type === "explain") {
        if (mark !== false) needsTeacherReview++;
        continue;
      }
      if (q.type === "mc") {
        if (ans !== q.answerKey) {
          incorrect++;
          insufficient.push({
            studentId: s.studentId,
            submissionId: s.submissionId,
            position: q.position,
            question: q.prompt,
            answer: ans,
            answerKey: q.answerKey,
            kind: "unmatched",
            description:
              "Incorrect multiple-choice answer; no misconception rule covers this option.",
            source: "deterministic",
          });
        }
        continue;
      }
      const c = classify(q.prompt, q.answerKey, ans, s.work[q.position] ?? "");
      if (c.kind === "correct") continue;
      incorrect++;
      const ev: Evidence = {
        submissionId: s.submissionId,
        position: q.position,
        question: q.prompt,
        answer: ans,
        answerKey: q.answerKey,
        kind: c.kind,
        description: c.description,
        source: "deterministic",
      };
      if (CONCEPTUAL.includes(c.kind)) {
        const eq = parseLinear(q.prompt);
        const shown = (s.work[q.position] ?? "").replace(/\s/g, "");
        const expected = eq
          ? `${eq.a}x=${formatNumber(c.kind.startsWith("constant_sign") ? eq.c + eq.b : eq.rhs)}`
          : "";
        if (!expected || !shown.includes(expected)) {
          needsTeacherReview++;
          insufficient.push({
            ...ev,
            studentId: s.studentId,
            description:
              "Final answer matches a possible error, but no supporting work step is available. Teacher review required.",
          });
        } else {
          ev.description += ` Supporting work: “${expected}”.`;
          byStudent.set(s.studentId, [...(byStudent.get(s.studentId) ?? []), ev]);
        }
      } else if (c.kind === "slip") isolated.push({ ...ev, studentId: s.studentId });
      else insufficient.push({ ...ev, studentId: s.studentId });
    }
  }
  const members = [...byStudent.entries()].map(([studentId, evidence]) => ({
    studentId,
    evidence,
  }));
  const clusters: ClusterOut[] = [];
  let individual: { studentId: string; evidence: Evidence[] }[] = [];
  if (members.length >= 2) {
    const kinds = new Map<string, number>();
    members.forEach((m) =>
      m.evidence.forEach((e) => kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1)),
    );
    clusters.push({
      family: "inverse_operations",
      title: "Inverse operations when isolating x",
      insight: "Using inverse operations to isolate the variable",
      rationale:
        "Each grouped response is a two-step equation where x was not isolated with inverse operations. Answers were checked arithmetically against recognised mistakes: " +
        [...kinds.entries()].map(([k, n]) => `${KIND_LABEL[k as ErrorKind]} (${n})`).join("; ") +
        ".",
      members,
    });
  } else individual = members;
  return {
    engine: "rules-v2",
    isLiveAi: false,
    responses,
    incorrect,
    needsTeacherReview,
    clusters,
    individual,
    isolated: isolated as AnalysisResult["isolated"],
    insufficient,
    message: clusters.length ? null : INSUFFICIENT,
  };
}

/** Feedback drafts are templated from verified evidence; they never claim to know what the student thought. */
export function draftFeedback(ev: Evidence): { body: string; nextStep: string } {
  const e = parseLinear(ev.question);
  const next = "Practice isolating x: undo the constant first, then divide by the coefficient.";
  if (!e)
    return {
      body: "Let's look at this question together. Compare your steps with the worked solution.",
      nextStep: next,
    };
  const lhs = `${e.a}x = ${formatNumber(e.rhs)}`,
    sol = formatNumber(e.sol),
    b = e.b,
    bop = `${b >= 0 ? "+" : "−"} ${Math.abs(b)}`,
    inv = b >= 0 ? `subtract ${b}` : `add ${Math.abs(b)}`;
  const t: Partial<Record<ErrorKind, string>> = {
    no_divide: `Good attempt! You correctly removed the constant and got ${lhs}. Your next step is to divide both sides by ${e.a}, the coefficient of x, so x = ${sol}.`,
    multiply: `You removed the constant correctly (${lhs}). To undo multiplying by ${e.a}, divide both sides by ${e.a} instead of multiplying, so x = ${sol}.`,
    constant_sign: `Check your first step. To undo ${bop}, ${inv} on both sides, which gives ${lhs}. Your division step was right, so then x = ${sol}.`,
    constant_sign_no_divide: `Two steps to check. First, undo ${bop} by doing the opposite (${inv}), which gives ${lhs}. Then undo × ${e.a} by dividing both sides by ${e.a}, so x = ${sol}.`,
  };
  return {
    body:
      t[ev.kind] ??
      "Compare your steps with the worked solution and find the first step that changed.",
    nextStep: next,
  };
}
