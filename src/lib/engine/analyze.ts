import {
  classify,
  CONCEPTUAL,
  parseLinear,
  parseEquation,
  formatNumber,
  type ErrorKind,
} from "./math";

export type QuestionIn = {
  position: number;
  type: "mc" | "short" | "math" | "explain";
  prompt: string;
  answerKey: string | null;
  passage?: string;
  rubric?: string[];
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
  kind: ErrorKind | ElaKind;
  description: string;
  source: "deterministic" | "ai";
  tag: string;
  tagLabel: string;
  line?: string;
};
export type ElaKind =
  | "missing_claim"
  | "missing_evidence"
  | "missing_reasoning"
  | "alternative_reading"
  | "ela_complete"
  | "blank";
export type ClusterOut = {
  family: string;
  title: string;
  insight: string;
  rationale: string;
  members: { studentId: string; evidence: Evidence[] }[];
};
export type Tagged = {
  studentId: string;
  submissionId: string;
  position: number;
  tag: string;
  tagLabel: string;
  kind: string;
  description: string;
};
export type AnalysisResult = {
  engine: string;
  isLiveAi: boolean;
  responses: number;
  incorrect: number;
  needsTeacherReview: number;
  clusters: ClusterOut[];
  individual: { studentId: string; evidence: Evidence[] }[];
  isolated: (Evidence & { studentId?: string })[];
  insufficient: (Evidence & { studentId: string })[];
  tagged: Tagged[];
  message: string | null;
};

export const INSUFFICIENT = "Insufficient evidence to identify a recurring misconception.";
const KIND_LABEL: Partial<Record<string, string>> = {
  no_divide: "coefficient not divided out",
  multiply: "multiplied instead of divided",
  constant_sign: "constant moved with the wrong operation",
  constant_sign_no_divide: "wrong operation on the constant and no division",
  partial_distribute: "distributed to only the first term",
  distribute_sign: "sign error while distributing",
  wrong_inverse: "wrong inverse operation",
  stopped_early: "stopped before isolating x",
  both_sides: "variables on both sides",
  like_terms: "like terms not combined",
  fraction: "fraction not undone",
  sign: "sign error",
  missing_evidence: "claim without textual evidence",
  missing_reasoning: "quotation without reasoning",
  missing_claim: "evidence without a claim",
};

const OLD_CONCEPTUAL = new Set<ErrorKind>([
  "no_divide",
  "multiply",
  "constant_sign",
  "constant_sign_no_divide",
]);

function familyOf(tag: string, label: string) {
  return { family: tag, title: label };
}

/** Deterministic analysis. Equation steps are checked arithmetically. Written responses are drafted for teacher review and are not marked as the only correct reading. */
export function analyzeDeterministic(
  questions: QuestionIn[],
  subs: SubmissionIn[],
): AnalysisResult {
  const grouped = new Map<string, { title: string; byStudent: Map<string, Evidence[]> }>();
  const isolated: (Evidence & { studentId: string })[] = [];
  const insufficient: (Evidence & { studentId: string })[] = [];
  const tagged: Tagged[] = [];
  let responses = 0,
    incorrect = 0,
    needsTeacherReview = 0;
  const pushGroup = (studentId: string, ev: Evidence) => {
    const g = grouped.get(ev.tag) ?? { title: ev.tagLabel, byStudent: new Map() };
    g.byStudent.set(studentId, [...(g.byStudent.get(studentId) ?? []), ev]);
    grouped.set(ev.tag, g);
  };
  for (const s of subs) {
    for (const q of questions) {
      const ans = (s.answers[q.position] ?? "").trim();
      const work = s.work[q.position] ?? "";
      if (!ans && !work.trim()) continue;
      responses++;
      const mark = s.marks[q.position];
      if (mark === true) {
        tagged.push({
          studentId: s.studentId,
          submissionId: s.submissionId,
          position: q.position,
          tag: "correct",
          tagLabel: "Correct solution",
          kind: "correct",
          description: "Marked correct by the teacher.",
        });
        continue;
      }
      if (q.type === "short" || q.type === "explain") {
        const ela = analyzeEla(q, ans);
        const ev = elaEvidence(s, q, ans, ela);
        tagged.push({
          studentId: s.studentId,
          submissionId: s.submissionId,
          position: q.position,
          tag: ev.tag,
          tagLabel: ev.tagLabel,
          kind: ev.kind,
          description: ev.description,
        });
        needsTeacherReview++;
        if (ela.kind === "ela_complete" || ela.kind === "alternative_reading" || ela.kind === "blank")
          insufficient.push({ ...ev, studentId: s.studentId });
        else pushGroup(s.studentId, ev);
        continue;
      }
      if (q.type === "mc") {
        if (ans !== q.answerKey) {
          incorrect++;
          const ev: Evidence = {
            submissionId: s.submissionId,
            position: q.position,
            question: q.prompt,
            answer: ans,
            answerKey: q.answerKey,
            kind: "unmatched",
            description: "Incorrect multiple-choice answer. Compare the choice with the key and edit this draft.",
            source: "deterministic",
            tag: "teacher_review",
            tagLabel: "Needs a teacher look",
          };
          insufficient.push({ ...ev, studentId: s.studentId });
          tagged.push({
            studentId: s.studentId,
            submissionId: s.submissionId,
            position: q.position,
            tag: ev.tag,
            tagLabel: ev.tagLabel,
            kind: ev.kind,
            description: ev.description,
          });
        }
        continue;
      }
      const c = classify(q.prompt, q.answerKey, ans, work);
      const ev: Evidence = {
        submissionId: s.submissionId,
        position: q.position,
        question: q.prompt,
        answer: ans,
        answerKey: q.answerKey,
        kind: c.kind,
        description: c.description,
        source: "deterministic",
        tag: c.tag,
        tagLabel: c.tagLabel,
        ...(c.line ? { line: c.line } : {}),
      };
      tagged.push({
        studentId: s.studentId,
        submissionId: s.submissionId,
        position: q.position,
        tag: c.tag,
        tagLabel: c.tagLabel,
        kind: c.kind,
        description: c.description,
      });
      if (c.kind === "correct") continue;
      incorrect++;
      if (CONCEPTUAL.includes(c.kind as ErrorKind)) {
        if (OLD_CONCEPTUAL.has(c.kind as ErrorKind)) {
          const eq = parseLinear(q.prompt);
          const shown = work.replace(/\s/g, "");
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
            pushGroup(s.studentId, ev);
          }
        } else if (!work.trim() && !ans.includes("=")) {
          needsTeacherReview++;
          insufficient.push({ ...ev, studentId: s.studentId });
        } else pushGroup(s.studentId, ev);
      } else if (c.kind === "slip" || c.kind === "arithmetic") isolated.push({ ...ev, studentId: s.studentId });
      else {
        if (c.kind === "final_only" || c.kind === "unsupported" || c.kind === "unmatched")
          needsTeacherReview++;
        insufficient.push({ ...ev, studentId: s.studentId });
      }
    }
  }
  const clusters: ClusterOut[] = [];
  const individual: { studentId: string; evidence: Evidence[] }[] = [];
  for (const [family, g] of grouped) {
    const members = [...g.byStudent.entries()].map(([studentId, evidence]) => ({
      studentId,
      evidence,
    }));
    if (members.length >= 2) {
      const kinds = new Map<string, number>();
      members.forEach((m) =>
        m.evidence.forEach((e) => kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1)),
      );
      clusters.push({
        family,
        title: g.title,
        insight: g.title,
        rationale:
          "Each grouped response was checked against the question and the shown steps: " +
          [...kinds.entries()].map(([k, n]) => `${KIND_LABEL[k] ?? k} (${n})`).join("; ") +
          ".",
        members,
      });
    } else individual.push(...members);
  }
  const ela = questions.some((q) => q.type === "short" || q.type === "explain");
  return {
    engine: ela ? "Claim, evidence, and reasoning" : "Automated equation check",
    isLiveAi: false,
    responses,
    incorrect,
    needsTeacherReview,
    clusters,
    individual,
    isolated,
    insufficient,
    tagged,
    message: clusters.length ? null : INSUFFICIENT,
  };
}

export type ElaReading = {
  kind: ElaKind;
  description: string;
  body: string;
  nextStep: string;
  tag: string;
  tagLabel: string;
};

export function analyzeEla(q: QuestionIn, answer: string): ElaReading {
  const text = answer.trim();
  const passage = (q.passage ?? "").replace(/\s+/g, " ").trim();
  const quoted = /["“”‘’'][^"“”‘’']{4,}["“”‘’']/.test(text);
  const words = passage
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter((w) => w.length > 4);
  const lower = text.toLowerCase();
  const overlap = words.filter((w) => lower.includes(w)).length >= 3;
  const hasEvidence = quoted || overlap;
  const hasReason = /\b(because|this shows|this suggests|therefore|which means|so that|this contrast)\b/i.test(
    text,
  );
  const hasClaim = text.length > 25 && !/^["“]/.test(text);
  if (!text)
    return {
      kind: "blank",
      tag: "teacher_review",
      tagLabel: "Needs a teacher look",
      description: "No written response.",
      body: "There is no response yet. When you write, state a claim, quote the passage, and explain how the quotation supports your claim.",
      nextStep: "Add a claim, a quotation, and a because sentence.",
    };
  if (!hasClaim)
    return {
      kind: "missing_claim",
      tag: "claim_evidence_reasoning",
      tagLabel: "Connecting claims, evidence, and reasoning",
      description: "The response does not yet state a claim.",
      body: "Open with a claim that answers the prompt. Then add a quotation from the passage and a sentence that explains how the quotation supports your claim.",
      nextStep: "Write one sentence that states your interpretation.",
    };
  if (!hasEvidence)
    return {
      kind: "missing_evidence",
      tag: "textual_evidence",
      tagLabel: "Explaining how textual evidence supports a claim",
      description: "Missing rubric element: textual evidence.",
      body: "Your claim gives a clear interpretation. Add a specific quotation from the passage, then explain how that detail supports your claim.",
      nextStep: "Choose one detail and connect it to your interpretation.",
    };
  if (!hasReason)
    return {
      kind: "missing_reasoning",
      tag: "claim_evidence_reasoning",
      tagLabel: "Connecting claims, evidence, and reasoning",
      description: "Missing rubric element: reasoning connecting quotation to claim.",
      body: "You included a detail from the passage. Explain how these words support your claim. A quotation needs a connection, such as “This suggests… because…”.",
      nextStep: "After the quotation, add: “This suggests… because…”.",
    };
  const model = (q.answerKey ?? "").trim();
  const alternative =
    model.length > 20 &&
    model
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 4 && lower.includes(w)).length < 2;
  if (alternative || /\b(might|could|rather than|another way|instead)\b/i.test(text))
    return {
      kind: "alternative_reading",
      tag: "teacher_review",
      tagLabel: "Alternative reading for teacher review",
      description: "A plausible alternative reading. The teacher decides whether it meets the rubric.",
      body: "This is a plausible alternative reading, so it stays with you for review. The response states an interpretation and should be checked against your passage and rubric before any score or share.",
      nextStep: "Decide whether this reading answers the prompt, then edit the feedback.",
    };
  return {
    kind: "ela_complete",
    tag: "claim_evidence_reasoning",
    tagLabel: "Claim, evidence, and reasoning present",
    description: "Claim, evidence, and reasoning are all present. Interpretation stays with the teacher.",
    body: "Your draft includes a claim, evidence from the text, and reasoning. Your teacher will review the interpretation. Stretch: name a second plausible reading of the same detail.",
    nextStep: "Add one sentence that considers another way to read the passage.",
  };
}

function elaEvidence(
  s: SubmissionIn,
  q: QuestionIn,
  answer: string,
  ela: ElaReading,
): Evidence {
  return {
    submissionId: s.submissionId,
    position: q.position,
    question: q.prompt,
    answer,
    answerKey: q.answerKey,
    kind: ela.kind,
    description: ela.description,
    source: "deterministic",
    tag: ela.tag,
    tagLabel: ela.tagLabel,
  };
}

/** Feedback drafts are templated from verified evidence; they never claim to know what the student thought. */
export function draftFeedback(ev: Evidence): { body: string; nextStep: string } {
  const e = parseLinear(ev.question);
  const eq = parseEquation(ev.question);
  const sol = e ? formatNumber(e.sol) : eq ? formatNumber(eq.sol) : null;
  if (ev.kind === "correct")
    return {
      body: `Nice work. Your solution checks${sol ? ` (x = ${sol})` : ""}. Stretch: write a similar equation and explain the first step out loud or on paper.`,
      nextStep: "Create a similar problem and explain the first step.",
    };
  if (ev.kind === "final_only")
    return {
      body: `${ev.description} Please show every line, starting from the original equation and changing one operation on both sides.`,
      nextStep: "Resubmit the solution with each step written out.",
    };
  if (ev.kind === "partial_distribute")
    return {
      body: `${ev.description} The factor has to multiply every term inside the parentheses, not only x.`,
      nextStep: "Distribute to every term, then isolate x.",
    };
  if (e && (ev.kind === "no_divide" || ev.kind === "multiply" || ev.kind === "constant_sign" || ev.kind === "constant_sign_no_divide")) {
    const lhs = `${e.a}x = ${formatNumber(e.rhs)}`;
    const b = e.b;
    const bop = `${b >= 0 ? "+" : "−"} ${Math.abs(b)}`;
    const inv = b >= 0 ? `subtract ${b}` : `add ${Math.abs(b)}`;
    const t: Partial<Record<ErrorKind, string>> = {
      no_divide: `Good attempt! You correctly removed the constant and got ${lhs}. Your next step is to divide both sides by ${e.a}, the coefficient of x, so x = ${sol}.`,
      multiply: `You removed the constant correctly (${lhs}). To undo multiplying by ${e.a}, divide both sides by ${e.a} instead of multiplying, so x = ${sol}.`,
      constant_sign: `Check your first step. To undo ${bop}, ${inv} on both sides, which gives ${lhs}. Your division step was right, so then x = ${sol}.`,
      constant_sign_no_divide: `Two steps to check. First, undo ${bop} by doing the opposite (${inv}), which gives ${lhs}. Then undo × ${e.a} by dividing both sides by ${e.a}, so x = ${sol}.`,
    };
    return {
      body: t[ev.kind] ?? ev.description,
      nextStep: "Practice isolating x: undo the constant first, then divide by the coefficient.",
    };
  }
  if (ev.kind === "missing_evidence" || ev.kind === "missing_reasoning" || ev.kind === "missing_claim" || ev.kind === "alternative_reading" || ev.kind === "ela_complete" || ev.kind === "blank") {
    const reading = analyzeEla(
      { position: ev.position, type: "explain", prompt: ev.question, answerKey: ev.answerKey },
      ev.answer,
    );
    return { body: reading.body, nextStep: reading.nextStep };
  }
  if (ev.line)
    return {
      body: `The first line to revisit is “${ev.line}”. ${ev.description}`,
      nextStep: sol ? `Redo that line, then finish so x = ${sol}.` : "Redo that line and check it against the answer key.",
    };
  return {
    body:
      ev.description ||
      "Compare your steps with the worked solution and find the first step that changed.",
    nextStep: "Practice isolating x: undo one operation at a time on both sides.",
  };
}

export function draftsFor(
  questions: QuestionIn[],
  subs: SubmissionIn[],
  result: AnalysisResult,
): Map<string, { evidence: Evidence; body: string; nextStep: string }> {
  const map = new Map<string, { evidence: Evidence; body: string; nextStep: string }>();
  const add = (studentId: string, ev: Evidence) => {
    if (map.has(studentId)) return;
    const ela =
      ev.kind === "missing_evidence" ||
      ev.kind === "missing_reasoning" ||
      ev.kind === "missing_claim" ||
      ev.kind === "alternative_reading" ||
      ev.kind === "ela_complete";
    const draft = ela
      ? analyzeEla(
          questions.find((q) => q.position === ev.position) ?? {
            position: ev.position,
            type: "explain",
            prompt: ev.question,
            answerKey: ev.answerKey,
          },
          ev.answer,
        )
      : null;
    map.set(studentId, {
      evidence: ev,
      body: draft?.body ?? draftFeedback(ev).body,
      nextStep: draft?.nextStep ?? draftFeedback(ev).nextStep,
    });
  };
  for (const c of result.clusters) for (const m of c.members) if (m.evidence[0]) add(m.studentId, m.evidence[0]);
  for (const m of result.individual) if (m.evidence[0]) add(m.studentId, m.evidence[0]);
  for (const ev of result.isolated) if (ev.studentId) add(ev.studentId, ev);
  for (const ev of result.insufficient) add(ev.studentId, ev);
  for (const s of subs) {
    if (map.has(s.studentId)) continue;
    const q = questions[0];
    if (!q) continue;
    const ans = (s.answers[q.position] ?? "").trim();
    if (!ans) continue;
    const c = classify(q.prompt, q.answerKey, ans, s.work[q.position] ?? "");
    add(s.studentId, {
      submissionId: s.submissionId,
      position: q.position,
      question: q.prompt,
      answer: ans,
      answerKey: q.answerKey,
      kind: c.kind,
      description: c.description,
      source: "deterministic",
      tag: c.tag,
      tagLabel: c.tagLabel,
      ...(c.line ? { line: c.line } : {}),
    });
  }
  return map;
}
