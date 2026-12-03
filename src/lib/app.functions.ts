import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { assignmentSchema, type Assignment, type Question, type Response } from "./miq";
function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}
export const getDemo = createServerFn({ method: "GET" })
  .inputValidator((v: string) => z.enum(["math", "ela"]).parse(v))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Demo unavailable");
    const db = createClient<Database>(url, key, {
      auth: { persistSession: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const r = await db.from("demo_assignments").select("*").eq("id", data).single();
    if (r.error) throw new Error("Demo unavailable");
    const c = r.data.content as {
      prompt: string;
      answerKey?: string;
      passage?: string;
      rubric?: string[];
      responses: Response[];
    };
    const a: Assignment = {
      id: r.data.id,
      title: r.data.title,
      subject: r.data.subject === "Math" ? "Math" : "English Language Arts",
      grade: r.data.grade,
      skill: r.data.skill,
      status: "published",
      demo: true,
      questions: [
        {
          position: 0,
          type: data === "math" ? "math" : "explain",
          prompt: c.prompt,
          answerKey: c.answerKey ?? null,
          ...(c.passage ? { passage: c.passage } : {}),
          ...(c.rubric ? { rubric: c.rubric } : {}),
        },
      ],
      responses: c.responses,
    };
    return a;
  });
export const getWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [p, r] = await Promise.all([
      db.from("profiles").select("*").eq("id", context.userId).single(),
      db.from("user_roles").select("role").eq("user_id", context.userId).maybeSingle(),
    ]);
    if (p.error) throw new Error("Your profile could not be loaded");
    const teacher = r.data?.role === "teacher";
    const results = await Promise.all([
      db.from("classrooms").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("assessments").select("*").order("created_at", { ascending: false }).limit(300),
      teacher
        ? db.from("assessment_questions").select("*").order("position").limit(3000)
        : db.from("student_questions").select("*").order("position").limit(3000),
      db.from("submissions").select("*").order("submitted_at", { ascending: false }).limit(1000),
      db.from("feedback").select("*").order("updated_at", { ascending: false }).limit(1000),
      db.from("lessons").select("*").order("title").limit(100),
      db.from("analysis_runs").select("*").order("run_at", { ascending: false }).limit(300),
      db.from("misconception_clusters").select("*").order("id").limit(1000),
      db.from("profiles").select("*").order("full_name").limit(1000),
      db.from("classroom_members").select("*").order("joined_at").limit(1000),
      db.from("submission_drafts").select("*").order("saved_at").limit(300),
      db.from("lesson_assignments").select("*").order("assigned_at").limit(1000),
      db.from("lesson_progress").select("*").order("started_at").limit(1000),
      db.from("lesson_recommendations").select("*").order("cluster_id").limit(1000),
      db.from("student_learning_gaps").select("*").limit(300),
      db.from("cluster_members").select("*").order("cluster_id").limit(1000),
    ]);
    const failure = results.find((x) => x.error);
    if (failure?.error) throw new Error("Your workspace could not be loaded. Please try again.");
    const [
      classes,
      assessments,
      questions,
      subs,
      feedback,
      lessons,
      runs,
      clusters,
      profiles,
      members,
      drafts,
      assigned,
      progress,
      recs,
      gaps,
      evidenceMembers,
    ] = results.map((x) => x.data ?? []);
    // The tuple retains each generated row shape; mapping below narrows at the boundary.
    return {
      profile: p.data,
      role: r.data?.role ?? null,
      userId: context.userId,
      classes: classes as Database["public"]["Tables"]["classrooms"]["Row"][],
      assessments: assessments as Database["public"]["Tables"]["assessments"]["Row"][],
      questions: questions as (
        | Database["public"]["Tables"]["assessment_questions"]["Row"]
        | Database["public"]["Views"]["student_questions"]["Row"]
      )[],
      subs: subs as Database["public"]["Tables"]["submissions"]["Row"][],
      feedback: feedback as Database["public"]["Tables"]["feedback"]["Row"][],
      lessons: lessons as Database["public"]["Tables"]["lessons"]["Row"][],
      runs: runs as Database["public"]["Tables"]["analysis_runs"]["Row"][],
      clusters: clusters as Database["public"]["Tables"]["misconception_clusters"]["Row"][],
      profiles: profiles as Database["public"]["Tables"]["profiles"]["Row"][],
      members: members as Database["public"]["Tables"]["classroom_members"]["Row"][],
      drafts: drafts as Database["public"]["Tables"]["submission_drafts"]["Row"][],
      assigned: assigned as Database["public"]["Tables"]["lesson_assignments"]["Row"][],
      progress: progress as Database["public"]["Tables"]["lesson_progress"]["Row"][],
      recs: recs as Database["public"]["Tables"]["lesson_recommendations"]["Row"][],
      gaps: gaps as Database["public"]["Views"]["student_learning_gaps"]["Row"][],
      evidenceMembers: evidenceMembers as Database["public"]["Tables"]["cluster_members"]["Row"][],
    };
  });
export type Workspace = Awaited<ReturnType<typeof getWorkspace>>;
export function workspaceAssignment(w: Workspace, id: string): Assignment | null {
  const row = w.assessments.find((a) => a.id === id);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    subject: row.subject === "English Language Arts" ? "English Language Arts" : "Math",
    grade: row.grade,
    skill: row.skill,
    status: row.status,
    classroom_id: row.classroom_id,
    instructions: row.instructions ?? "",
    questions: w.questions
      .filter((q) => q.assessment_id === id)
      .map((q) => ({
        position: q.position ?? 0,
        type: (q.type ?? "short") as Question["type"],
        prompt: q.prompt ?? "",
        answerKey: "answer_key" in q ? q.answer_key : null,
        passage: q.passage ?? "",
        rubric: strings(q.rubric),
        options: strings(q.options),
      })),
    responses: w.subs
      .filter((s) => s.assessment_id === id)
      .map((s) => ({
        id: s.student_id,
        name: w.profiles.find((p) => p.id === s.student_id)?.full_name ?? "Student",
        answer: strings(s.answers)[0] ?? "",
        work: strings(s.work)[0] ?? "",
        answers: strings(s.answers),
        works: strings(s.work),
      })),
  };
}
export const createAssignment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => assignmentSchema.parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("assessments")
      .insert({
        classroom_id: data.classroomId,
        title: data.title,
        subject: data.subject,
        grade: data.grade,
        skill: data.skill,
        instructions: data.instructions,
      })
      .select("id")
      .single();
    if (r.error) throw new Error("Assignment could not be saved");
    const q = await context.supabase
      .from("assessment_questions")
      .insert(
        data.questions.map((q) => ({
          assessment_id: r.data.id,
          position: q.position,
          type: q.type,
          prompt: q.prompt,
          answer_key: q.answerKey,
          passage: q.passage,
          rubric: q.rubric,
          options: q.options,
        })),
      );
    if (q.error) {
      await context.supabase.from("assessments").delete().eq("id", r.data.id);
      throw new Error("Questions could not be saved");
    }
    return r.data.id;
  });
const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("onboard"),
    role: z.enum(["teacher", "student"]),
    name: z.string().min(2).max(120),
    school: z.string().max(200),
  }),
  z.object({
    action: z.literal("class"),
    name: z.string().min(2).max(120),
    grade: z.number().int().min(6).max(12),
    subject: z.enum(["Math", "English Language Arts"]),
  }),
  z.object({ action: z.literal("archive"), id: z.string().uuid(), value: z.boolean() }),
  z.object({ action: z.literal("publish"), id: z.string().uuid() }),
  z.object({
    action: z.literal("grade"),
    id: z.string().uuid(),
    grade: z.number().int().min(6).max(12),
  }),
  z.object({ action: z.literal("join"), code: z.string().min(4).max(30) }),
  z.object({
    action: z.literal("draft"),
    id: z.string().uuid(),
    answers: z.array(z.string().max(24000)).max(30),
    work: z.array(z.string().max(24000)).max(30),
  }),
  z.object({
    action: z.literal("submit"),
    id: z.string().uuid(),
    answers: z.array(z.string().max(24000)).max(30),
    work: z.array(z.string().max(24000)).max(30),
  }),
  z.object({
    action: z.literal("cluster"),
    id: z.string().uuid(),
    status: z.enum(["confirmed", "rejected"]),
    insight: z.string().min(2).max(2000),
    shared: z.boolean(),
  }),
  z.object({
    action: z.literal("feedback"),
    id: z.string().uuid(),
    body: z.string().min(1).max(4000),
    nextStep: z.string().max(2000),
    status: z.enum(["draft", "edited", "approved", "rejected"]),
    share: z.boolean(),
  }),
  z.object({
    action: z.literal("mark"),
    id: z.string().uuid(),
    marks: z.array(z.boolean().nullable()).max(30),
  }),
  z.object({
    action: z.literal("lesson"),
    clusterId: z.string().uuid(),
    lessonId: z.string().max(120),
  }),
  z.object({
    action: z.literal("progress"),
    lessonId: z.string().max(120),
    answer: z.string().max(24000),
    complete: z.boolean(),
    answers: z.record(z.string(), z.string().max(24000)).optional(),
    steps: z.record(z.string(), z.boolean()).optional(),
  }),
  z.object({
    action: z.literal("import"),
    id: z.string().uuid(),
    rows: z
      .array(
        z.object({
          studentId: z.string().uuid(),
          answers: z.array(z.string().max(24000)).max(30),
          work: z.array(z.string().max(24000)).max(30),
        }),
      )
      .max(500),
  }),
]);
export type Action = z.infer<typeof actionSchema>;
export const mutateWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => actionSchema.parse(v))
  .handler(async ({ data: d, context: c }) => {
    const db = c.supabase;
    let result: { error: { message: string } | null };
    switch (d.action) {
      case "onboard":
        result = await db.rpc("complete_onboarding", {
          p_role: d.role,
          p_name: d.name,
          p_school: d.school,
        });
        break;
      case "class": {
        const p = await db.from("profiles").select("school_id").eq("id", c.userId).single();
        if (!p.data?.school_id) throw new Error("Complete teacher setup first");
        result = await db
          .from("classrooms")
          .insert({
            owner_id: c.userId,
            school_id: p.data.school_id,
            name: d.name,
            grade: d.grade,
            subject: d.subject,
          });
        break;
      }
      case "archive":
        result = await db.from("classrooms").update({ archived: d.value }).eq("id", d.id);
        break;
      case "publish":
        result = await db
          .from("assessments")
          .update({ status: "published", published_at: new Date().toISOString() })
          .eq("id", d.id);
        break;
      case "grade":
        result = await db
          .from("assessments")
          .update({ grade: d.grade })
          .eq("id", d.id)
          .is("grade", null);
        break;
      case "join":
        result = await db.rpc("join_classroom", { code: d.code });
        break;
      case "draft":
        result = await db
          .from("submission_drafts")
          .upsert({
            assessment_id: d.id,
            student_id: c.userId,
            answers: d.answers,
            work: d.work,
            saved_at: new Date().toISOString(),
          });
        break;
      case "submit":
        result = await db.rpc("submit_assessment", {
          p_assessment: d.id,
          p_answers: d.answers,
          p_work: d.work,
        });
        break;
      case "cluster":
        result = await db
          .from("misconception_clusters")
          .update({
            status: d.status,
            insight: d.insight,
            shared_with_students: d.status === "confirmed" && d.shared,
            decided_at: new Date().toISOString(),
          })
          .eq("id", d.id);
        break;
      case "feedback":
        if (d.share && d.status !== "approved") throw new Error("Approve feedback before sharing");
        result = await db
          .from("feedback")
          .update({
            body: d.body,
            next_step: d.nextStep,
            status: d.status,
            released_at: d.share ? new Date().toISOString() : null,
          })
          .eq("id", d.id);
        break;
      case "mark":
        result = await db.from("submissions").update({ teacher_marks: d.marks }).eq("id", d.id);
        break;
      case "lesson": {
        const rec = await db
          .from("lesson_recommendations")
          .update({ status: "approved", decided_at: new Date().toISOString() })
          .eq("cluster_id", d.clusterId);
        if (rec.error) throw new Error("Lesson approval failed");
        const members = await db
          .from("cluster_members")
          .select("student_id")
          .eq("cluster_id", d.clusterId)
          .eq("isolated", false)
          .limit(500);
        result = await db.from("lesson_assignments").upsert(
          (members.data ?? []).map((m) => ({
            lesson_id: d.lessonId,
            student_id: m.student_id,
            cluster_id: d.clusterId,
            assigned_by: c.userId,
          })),
          { ignoreDuplicates: true },
        );
        break;
      }
      case "progress":
        result = await db
          .from("lesson_progress")
          .upsert({
            lesson_id: d.lessonId,
            student_id: c.userId,
            answers: d.answers ?? { practice: d.answer },
            steps_done: d.steps ?? { reviewed: true },
            completed_at: d.complete ? new Date().toISOString() : null,
          });
        break;
      case "import":
        result = await db
          .from("submissions")
          .insert(
            d.rows.map((r) => ({
              assessment_id: d.id,
              student_id: r.studentId,
              answers: r.answers,
              work: r.work,
              source: "csv",
            })),
          );
        break;
    }
    if (result.error)
      throw new Error(
        result.error.message.includes("Confirm")
          ? result.error.message
          : "This change could not be saved. Check the assignment status and your access.",
      );
    return { ok: true };
  });
export const runAssessmentAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.string().uuid().parse(v))
  .handler(async ({ data: id, context }) => {
    const db = context.supabase;
    const [ar, qr, sr] = await Promise.all([
      db.from("assessments").select("*").eq("id", id).single(),
      db.from("assessment_questions").select("*").eq("assessment_id", id).order("position"),
      db.from("submissions").select("*").eq("assessment_id", id).order("submitted_at").limit(500),
    ]);
    if (ar.error || qr.error || sr.error) throw new Error("Assessment unavailable");
    const own = await db.rpc("owns_assessment", { a: id });
    if (!own.data) throw new Error("Teacher access required");
    if (ar.data.subject === "English Language Arts")
      throw new Error(
        "ELA responses need teacher review. Sample analysis is available in the fictional demo only.",
      );
    const { runAnalysis } = await import("./ai/run.server");
    const q = (qr.data ?? []).map((q) => ({
      position: q.position,
      type: q.type as Question["type"],
      prompt: q.prompt,
      answerKey: q.answer_key,
    }));
    const s = (sr.data ?? []).map((s) => ({
      submissionId: s.id,
      studentId: s.student_id,
      studentName: "Student",
      answers: strings(s.answers),
      work: strings(s.work),
      marks: Array.isArray(s.teacher_marks)
        ? s.teacher_marks.map((m) => (typeof m === "boolean" ? m : null))
        : [],
    }));
    const analyzed = await runAnalysis(q, s, fetch, process.env);
    const payload = {
      engine: analyzed.result.engine,
      summary: analyzed.result,
      clusters: analyzed.result.clusters.map((cl) => ({
        ...cl,
        drafts: cl.members.flatMap((m) => {
          const draft = analyzed.drafts.get(m.studentId);
          if (!draft) return [];
          return [
            {
              student_id: m.studentId,
              submission_id: draft.evidence.submissionId,
              position: draft.evidence.position,
              body: draft.body,
              next_step: draft.nextStep,
              generated_by: draft.generatedBy,
            },
          ];
        }),
      })),
    };
    const r = await db.rpc("miq_store_analysis", {
      p_assessment: id,
      p_payload: JSON.parse(JSON.stringify(payload)) as Json,
    });
    if (r.error) throw new Error("Analysis could not be saved");
    return { engine: analyzed.result.engine, review: analyzed.result.needsTeacherReview };
  });
