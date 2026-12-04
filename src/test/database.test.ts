import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, it, expect } from "vitest";
let db: PGlite;
const teacher = "00000000-0000-4000-8000-000000000001",
  student = "00000000-0000-4000-8000-000000000002",
  other = "00000000-0000-4000-8000-000000000003";
let classId = "",
  assessmentId = "",
  clusterId = "",
  feedbackId = "";
async function asUser(id: string, sql: string, params: unknown[] = []) {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("SET ROLE authenticated");
  try {
    return await db.query<Record<string, unknown>>(sql, params);
  } finally {
    await db.exec("RESET ROLE");
  }
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `CREATE ROLE anon NOLOGIN;CREATE ROLE authenticated NOLOGIN;CREATE ROLE service_role NOLOGIN BYPASSRLS;CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid PRIMARY KEY,email text UNIQUE,raw_user_meta_data jsonb NOT NULL DEFAULT '{}',email_confirmed_at timestamptz);CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role;GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;`,
  );
  // Supabase provides these storage primitives before application migrations run.
  await db.exec(`
    CREATE SCHEMA storage;
    CREATE TABLE storage.objects(bucket_id text NOT NULL, name text NOT NULL);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS
      $$ SELECT string_to_array(name, '/') $$;
    GRANT USAGE ON SCHEMA storage TO authenticated;
    GRANT SELECT, INSERT, DELETE ON storage.objects TO authenticated;
  `);
  for (const f of readdirSync("drizzle/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(readFileSync(`drizzle/migrations/${f}`, "utf8"));
  await db.query(
    "INSERT INTO auth.users(id,email,email_confirmed_at) VALUES($1,$2,now()),($3,$4,now()),($5,$6,now())",
    [teacher, "teacher@example.test", student, "student@example.test", other, "other@example.test"],
  );
  await asUser(teacher, "SELECT public.complete_onboarding('teacher','Teacher','School')");
  await asUser(student, "SELECT public.complete_onboarding('student','Student','')");
  await asUser(other, "SELECT public.complete_onboarding('student','Other','')");
  const c = await asUser(
    teacher,
    "INSERT INTO public.classrooms(owner_id,school_id,name,grade) SELECT id,school_id,'Grade 7',7 FROM public.profiles WHERE id=$1 RETURNING id,invite_code",
    [teacher],
  );
  classId = String(c.rows[0]?.["id"]);
  await asUser(student, "SELECT public.join_classroom($1)", [c.rows[0]?.["invite_code"]]);
  const a = await asUser(
    teacher,
    "INSERT INTO public.assessments(classroom_id,title,grade) VALUES($1,'Existing equation',7) RETURNING id",
    [classId],
  );
  assessmentId = String(a.rows[0]?.["id"]);
  await asUser(
    teacher,
    "INSERT INTO public.assessment_questions(assessment_id,position,type,prompt,answer_key) VALUES($1,0,'math','2x + 3 = 11','x = 4')",
    [assessmentId],
  );
  await asUser(teacher, "UPDATE public.assessments SET status='published' WHERE id=$1", [
    assessmentId,
  ]);
  const s = await asUser(
    student,
    `SELECT public.submit_assessment($1,'["x = 7"]','["2x = 14\\nx = 7"]') AS id`,
    [assessmentId],
  );
  const run = await asUser(
    teacher,
    "INSERT INTO public.analysis_runs(owner_id,assessment_id,engine,summary) VALUES($1,$2,'rules-v3','{}') RETURNING id",
    [teacher, assessmentId],
  );
  const cl = await asUser(
    teacher,
    "INSERT INTO public.misconception_clusters(run_id,family,title,insight,rationale) VALUES($1,'inverse_operations','Inverse operations','Undo then divide','Shown step 2x = 14') RETURNING id",
    [run.rows[0]?.["id"]],
  );
  clusterId = String(cl.rows[0]?.["id"]);
  await asUser(
    teacher,
    "INSERT INTO public.cluster_members(cluster_id,student_id,evidence) VALUES($1,$2,'[]')",
    [clusterId, student],
  );
  const f = await asUser(
    teacher,
    "INSERT INTO public.feedback(cluster_id,student_id,submission_id,body,generated_by) VALUES($1,$2,$3,'Subtract 3 first.','rules-v3') RETURNING id",
    [clusterId, student, s.rows[0]?.["id"]],
  );
  feedbackId = String(f.rows[0]?.["id"]);
}, 30000);
afterAll(async () => {
  await db.close();
});
it("creates profiles at signup and keeps roles separate", async () => {
  const r = await db.query<Record<string, unknown>>(
    "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles'",
  );
  expect(r.rows.some((row) => row["column_name"] === "role")).toBe(false);
  expect((await asUser(teacher, "SELECT role FROM public.user_roles")).rows).toHaveLength(1);
});
it("does not let a user change their stored role", async () => {
  await expect(
    asUser(student, "UPDATE public.user_roles SET role='teacher' WHERE user_id=$1", [student]),
  ).rejects.toThrow();
});
it("student cannot read a draft feedback row", async () =>
  expect(
    (await asUser(student, "SELECT id FROM public.feedback WHERE id=$1", [feedbackId])).rows,
  ).toHaveLength(0));
it("cannot approve feedback before pattern confirmation", async () =>
  await expect(
    asUser(teacher, "UPDATE public.feedback SET status='approved' WHERE id=$1", [feedbackId]),
  ).rejects.toThrow());
it("approved feedback is private until released", async () => {
  await asUser(teacher, "UPDATE public.misconception_clusters SET status='confirmed' WHERE id=$1", [
    clusterId,
  ]);
  await asUser(teacher, "UPDATE public.feedback SET status='approved' WHERE id=$1", [feedbackId]);
  expect(
    (await asUser(student, "SELECT id FROM public.feedback WHERE id=$1", [feedbackId])).rows,
  ).toHaveLength(0);
});
it("shared feedback is readable by its student and not another student", async () => {
  await asUser(teacher, "UPDATE public.feedback SET released_at=now() WHERE id=$1", [feedbackId]);
  expect(
    (await asUser(student, "SELECT id FROM public.feedback WHERE id=$1", [feedbackId])).rows,
  ).toHaveLength(1);
  expect(
    (await asUser(other, "SELECT id FROM public.feedback WHERE id=$1", [feedbackId])).rows,
  ).toHaveLength(0);
});
it("student-safe questions exclude the answer key", async () => {
  const r = await asUser(student, "SELECT * FROM public.student_questions WHERE assessment_id=$1", [
    assessmentId,
  ]);
  expect(r.rows).toHaveLength(1);
  expect(r.rows[0]).not.toHaveProperty("answer_key");
  await expect(
    asUser(student, "SELECT answer_key FROM public.assessment_questions WHERE assessment_id=$1", [
      assessmentId,
    ]),
  ).resolves.toMatchObject({ rows: [] });
});
it("published questions cannot be changed beneath saved answers", async () =>
  await expect(
    asUser(
      teacher,
      "UPDATE public.assessment_questions SET prompt='Different question' WHERE assessment_id=$1",
      [assessmentId],
    ),
  ).rejects.toThrow());
it("submission answers cannot be overwritten", async () =>
  await expect(
    asUser(student, "UPDATE public.submissions SET answers='[]' WHERE assessment_id=$1", [
      assessmentId,
    ]),
  ).rejects.toThrow());
it("submitting twice preserves the original response", async () => {
  await asUser(student, `SELECT public.submit_assessment($1,'["x = 99"]','[]')`, [assessmentId]);
  const r = await asUser(student, "SELECT answers FROM public.submissions WHERE assessment_id=$1", [
    assessmentId,
  ]);
  expect(r.rows[0]?.["answers"]).toEqual(["x = 7"]);
});
it("old math assignments can retain an unspecified grade and their original question", async () => {
  await db.query("UPDATE public.assessments SET grade=NULL WHERE id=$1", [assessmentId]);
  const r = await asUser(teacher, "SELECT grade,title FROM public.assessments WHERE id=$1", [
    assessmentId,
  ]);
  expect(r.rows[0]?.["grade"]).toBe(null);
  expect(r.rows[0]?.["title"]).toBe("Existing equation");
  expect(
    (
      await asUser(student, "SELECT prompt FROM public.student_questions WHERE assessment_id=$1", [
        assessmentId,
      ])
    ).rows[0]?.["prompt"],
  ).toBe("2x + 3 = 11");
});
it("both public demos have the specified subjects, grades, and fictional responses", async () => {
  await db.exec("SET ROLE anon");
  try {
    const r = await db.query<Record<string, unknown>>(
      "SELECT id,subject,grade,content FROM public.demo_assignments ORDER BY id",
    );
    expect(r.rows.map((x) => [x["id"], x["subject"], x["grade"]])).toEqual([
      ["ela", "English Language Arts", 10],
      ["math", "Math", 7],
    ]);
    expect(
      r.rows.every((x) => Array.isArray((x["content"] as { responses: unknown[] }).responses)),
    ).toBe(true);
  } finally {
    await db.exec("RESET ROLE");
  }
});

it("feedback cannot be linked to another student’s submission", async () => {
  await expect(
    asUser(teacher, "UPDATE public.feedback SET student_id=$1 WHERE id=$2", [other, feedbackId]),
  ).rejects.toThrow();
});
it("pattern members must have submitted to the assignment", async () => {
  await expect(
    asUser(
      teacher,
      "INSERT INTO public.cluster_members(cluster_id,student_id,evidence) VALUES($1,$2,'[]')",
      [clusterId, other],
    ),
  ).rejects.toThrow();
});
it("teacher approval and sharing actions are recorded", async () => {
  const r = await asUser(teacher, "SELECT action FROM public.approval_history WHERE actor_id=$1", [
    teacher,
  ]);
  expect(r.rows.map((x) => x["action"])).toContain("approved");
  expect(r.rows.map((x) => x["action"])).toContain("shared");
});
it("preserves the original lesson identifiers and question content", async () => {
  const r = await asUser(
    teacher,
    "SELECT id,content FROM public.lessons WHERE id IN ('inverse-ops','isolate-steps') ORDER BY id",
  );
  expect(r.rows.map((x) => x["id"])).toEqual(["inverse-ops", "isolate-steps"]);
  const content = r.rows[0]?.["content"] as { independent: { q: string }[] } | undefined;
  expect(content?.independent[0]?.q).toBe("Solve 4x + 1 = 13.");
});
it("retention maintenance is not callable by a student", async () => {
  await expect(asUser(student, "SELECT public.purge_expired_submissions()")).rejects.toThrow();
});
it("retention removes expired responses and their derived evidence together", async () => {
  await db.query(
    "UPDATE public.submissions SET submitted_at=now()-interval '366 days' WHERE assessment_id=$1",
    [assessmentId],
  );
  const r = await db.query<{ removed: number }>(
    "SELECT public.purge_expired_submissions() AS removed",
  );
  expect(r.rows[0]?.removed).toBe(1);
  expect(
    (await db.query("SELECT id FROM public.feedback WHERE id=$1", [feedbackId])).rows,
  ).toHaveLength(0);
  expect(
    (await db.query("SELECT id FROM public.misconception_clusters WHERE id=$1", [clusterId])).rows,
  ).toHaveLength(0);
  expect(
    (await db.query("SELECT id FROM public.submissions WHERE assessment_id=$1", [assessmentId]))
      .rows,
  ).toHaveLength(0);
});

it.each([
  [
    "Math",
    "negative_distribution",
    "-2x + 3 = 8\nx = -2.5",
    "Distribute the negative factor to both terms.",
  ],
  [
    "English Language Arts",
    "textual_evidence",
    "The charecter is nervous. “I cannot stay.”",
    "Explain how the quotation supports the claim.",
  ],
])(
  "saves %s image feedback privately without replacing submitted work",
  async (subject, family, corrected, body) => {
    const assignment = await asUser(
      teacher,
      "INSERT INTO public.assessments(classroom_id,title,grade,subject) VALUES($1,'Image feedback',7,$2) RETURNING id",
      [classId, subject],
    );
    const imageAssessmentId = assignment.rows[0]?.["id"];
    const english = subject === "English Language Arts";
    await asUser(
      teacher,
      "INSERT INTO public.assessment_questions(assessment_id,position,type,prompt) VALUES($1,0,$2,$3)",
      [
        imageAssessmentId,
        english ? "explain" : "math",
        english ? "Explain the speaker's motive." : "-2(x + 3) = 8",
      ],
    );
    await asUser(teacher, "UPDATE public.assessments SET status='published' WHERE id=$1", [
      imageAssessmentId,
    ]);
    await asUser(student, "SELECT public.submit_assessment($1,$2,$3)", [
      imageAssessmentId,
      JSON.stringify(["Original student response"]),
      JSON.stringify(["Original steps"]),
    ]);
    const before = await asUser(
      teacher,
      "SELECT answers, work FROM public.submissions WHERE assessment_id=$1",
      [imageAssessmentId],
    );
    const path = `${teacher}/${family}.png`;
    await asUser(teacher, "INSERT INTO storage.objects(bucket_id,name) VALUES('student-work',$1)", [
      path,
    ]);
    const image = await asUser(
      teacher,
      `
    INSERT INTO public.work_images(owner_id,assessment_id,student_id,question_position,storage_path,transcription)
    VALUES($1,$2,$3,0,$4,'[illegible]') RETURNING id`,
      [teacher, imageAssessmentId, student, path],
    );
    const id = image.rows[0]?.["id"];
    const grade = await asUser(
      teacher,
      "SELECT public.save_work_image_grade($1,$2,$3,'Practice the next step',$4,$4) AS id",
      [id, corrected, body, family],
    );
    const savedFeedback = grade.rows[0]?.["id"];
    const saved = await asUser(
      teacher,
      `
    SELECT w.transcription,w.confirmed_text,f.body,f.status,c.family
    FROM public.work_images w JOIN public.feedback f ON f.id=w.feedback_id
    JOIN public.misconception_clusters c ON c.id=f.cluster_id WHERE w.id=$1`,
      [id],
    );
    expect(saved.rows).toEqual([
      { transcription: "[illegible]", confirmed_text: corrected, body, status: "draft", family },
    ]);
    expect(
      (await asUser(student, "SELECT id FROM public.feedback WHERE id=$1", [savedFeedback])).rows,
    ).toEqual([]);
    expect(
      (await asUser(student, "SELECT id FROM public.work_images WHERE id=$1", [id])).rows,
    ).toEqual([]);
    expect(
      (await asUser(student, "SELECT name FROM storage.objects WHERE name=$1", [path])).rows,
    ).toEqual([]);
    expect(
      (
        await asUser(
          teacher,
          "SELECT answers, work FROM public.submissions WHERE assessment_id=$1",
          [imageAssessmentId],
        )
      ).rows,
    ).toEqual(before.rows);
  },
);
