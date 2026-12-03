import { describe, it, expect } from "vitest";
import { classify, solutionSteps } from "./math";
import { analyzeDeterministic, draftFeedback, type QuestionIn, type SubmissionIn } from "./analyze";
import {
  analyzeAssignment,
  assignmentSchema,
  canStudentSeeFeedback,
  gradeLabel,
  type Assignment,
} from "../miq";
const q: QuestionIn[] = [
  { position: 0, type: "math", prompt: "Solve 2x + 3 = 11.", answerKey: "x = 4" },
];
const subs: SubmissionIn[] = [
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
describe("preserved equation checks", () => {
  it("recognizes the two distinct source math errors", () => {
    expect(classify(q[0]?.prompt ?? "", "x = 4", "x = 7").kind).toBe("constant_sign");
    expect(classify(q[0]?.prompt ?? "", "x = 4", "x = 14").kind).toBe("constant_sign_no_divide");
  });
  it("preserves the worked solution", () =>
    expect(solutionSteps("Solve 2x + 3 = 11.")).toEqual([
      "2x + 3 = 11",
      "2x = 8  (subtract 3 on both sides)",
      "x = 4  (divide both sides by 2)",
    ]));
  it("preserves the other equation patterns", () => {
    for (const [answer, kind] of [
      ["x = 4", "correct"],
      ["x = 8", "no_divide"],
      ["x = 16", "multiply"],
      ["x = 9", "unmatched"],
      ["banana", "unparsed"],
    ])
      expect(classify("2x + 3 = 11", "x = 4", answer ?? "").kind).toBe(kind);
  });
  it("requires a supporting work step to suggest a conceptual error", () => {
    const r = analyzeDeterministic(q, subs);
    expect(r.clusters).toHaveLength(1);
    expect(r.clusters[0]?.members[0]?.evidence[0]?.description).toContain(
      "Supporting work: “2x=14”",
    );
  });
  it("marks final-only answers for review rather than assigning their cause", () => {
    const r = analyzeDeterministic(
      q,
      subs.map((s) => ({ ...s, work: [] })),
    );
    expect(r.clusters).toHaveLength(0);
    expect(r.needsTeacherReview).toBe(2);
  });
  it("does not claim a recurring misconception from one response", () => {
    const s = subs[0];
    expect(analyzeDeterministic(q, s ? [s] : []).clusters).toHaveLength(0);
  });
  it("respects teacher marks", () =>
    expect(
      analyzeDeterministic(
        q,
        subs.map((s) => ({ ...s, marks: [true] })),
      ).incorrect,
    ).toBe(0));
  it("drafts different next steps for distinct errors", () => {
    const r = analyzeDeterministic(q, subs);
    const a = r.clusters[0]?.members[0]?.evidence[0],
      b = r.clusters[0]?.members[1]?.evidence[0];
    expect(a && draftFeedback(a).body).toContain("Your division step was right");
    expect(b && draftFeedback(b).body).toContain("Then undo × 2");
  });
});
describe("subject and grade rules", () => {
  const base = {
    title: "Assessment",
    subject: "Math",
    grade: 7,
    skill: "Inverse operations",
    classroomId: "00000000-0000-4000-8000-000000000001",
    instructions: "",
    questions: [
      {
        position: 0,
        type: "math",
        prompt: "2x + 3 = 11",
        answerKey: "x = 4",
        passage: "",
        rubric: [],
        options: [],
      },
    ],
  };
  it("supports each requested grade from 6 through 12", () => {
    for (let grade = 6; grade <= 12; grade++)
      expect(assignmentSchema.safeParse({ ...base, grade }).success).toBe(true);
    expect(assignmentSchema.safeParse({ ...base, grade: 5 }).success).toBe(false);
    expect(assignmentSchema.safeParse({ ...base, grade: 13 }).success).toBe(false);
  });
  it("requires grade for new assignments", () => {
    const { grade, ...without } = base;
    expect(assignmentSchema.safeParse(without).success).toBe(false);
    expect(grade).toBe(7);
  });
  it("requires one of the two requested subjects", () => {
    expect(assignmentSchema.safeParse({ ...base, subject: "English Language Arts" }).success).toBe(
      true,
    );
    expect(assignmentSchema.safeParse({ ...base, subject: "Science" }).success).toBe(false);
  });
  it("keeps a legacy missing grade unspecified", () =>
    expect(gradeLabel(null)).toBe("Grade unspecified"));
});
describe("feedback privacy", () => {
  it("does not show draft feedback even if release is requested", () =>
    expect(canStudentSeeFeedback("draft", true)).toBe(false));
  it("does not show approved but unshared feedback", () =>
    expect(canStudentSeeFeedback("approved", false)).toBe(false));
  it("shows feedback only after approval and sharing", () =>
    expect(canStudentSeeFeedback("approved", true)).toBe(true));
});
describe("ELA boundaries", () => {
  const a: Assignment = {
    id: "teacher-ela",
    title: "Literary interpretation",
    subject: "English Language Arts",
    grade: 10,
    skill: "Evidence",
    status: "published",
    questions: [
      { position: 0, type: "explain", prompt: "How does the character respond?", answerKey: null },
    ],
    responses: [
      { id: "riley", name: "Riley", answer: "An alternative valid interpretation.", work: "" },
    ],
  };
  it("does not apply sample analysis to arbitrary ELA responses", () => {
    const r = analyzeAssignment(a);
    expect(r.engine).toBe("Teacher review");
    expect(r.review).toBe(1);
    expect(r.drafts).toHaveLength(0);
  });
  it("keeps ambiguous sample interpretations for review", () => {
    const r = analyzeAssignment({
      ...a,
      id: "ela",
      demo: true,
      responses: [
        ...a.responses,
        { id: "alex", name: "Alex", answer: "Mara is ready for change.", work: "" },
        { id: "emma", name: "Emma", answer: "Mara is ready. “Leaving the gate open.”", work: "" },
      ],
    });
    expect(r.engine).toBe("Sample analysis");
    expect(r.review).toBe(1);
    expect(r.drafts[0]?.body).toContain("Add a specific quotation");
    expect(r.drafts[1]?.body).toContain("Explain how these words");
  });
});
