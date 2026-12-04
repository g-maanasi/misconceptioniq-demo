import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Plus, ArrowRight, Users, Copy, BookOpen, Send, Check, LockKeyhole } from "lucide-react";
import { workspaceQuery } from "@/lib/queries";
import {
  createAssignment,
  mutateWorkspace,
  workspaceAssignment,
  type Workspace,
  type Action,
} from "@/lib/app.functions";
import { PageHeading, Tag, Empty, DemoLinks } from "./primitives";
import { AssignmentReview, FeedbackEditor } from "./assignment-review";
import { gradeLabel, type Subject } from "@/lib/miq";
import { VideoRecommendations, SavedLessonVideos } from "./lesson-videos";
export function useWorkspace() {
  return useSuspenseQuery(workspaceQuery).data;
}
function useAction() {
  const fn = useServerFn(mutateWorkspace),
    qc = useQueryClient();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function act(action: Action) {
    setError("");
    setBusy(true);
    try {
      await fn({ data: action });
      await qc.invalidateQueries({ queryKey: ["workspace"] });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { act, error, busy };
}
export function Overview() {
  const w = useWorkspace();
  return (
    <>
      <PageHeading
        eyebrow="Your classroom, in focus"
        title={`Welcome, ${w.profile.full_name.split(" ")[0]}.`}
        description="A little evidence. A more meaningful next step."
        action={
          <Button asChild>
            <Link to="/teacher/assessments/new">
              <Plus />
              New assignment
            </Link>
          </Button>
        }
      />
      <div className="stats-grid">
        <Stat value={w.classes.filter((c) => !c.archived).length} label="Active classrooms" />
        <Stat value={w.assessments.length} label="Assignments" />
        <Stat
          value={w.feedback.filter((f) => f.released_at === null).length}
          label="Feedback to review"
        />
      </div>
      <div className="section-title">
        <h2>Recent assignments</h2>
      </div>
      {w.assessments.length ? (
        <div className="assignment-grid">
          {w.assessments.map((a) => (
            <AssignmentCard
              key={a.id}
              a={a}
              count={w.subs.filter((s) => s.assessment_id === a.id).length}
            />
          ))}
        </div>
      ) : (
        <Empty title="Your first assignment starts here">
          <p>Create a classroom, then add an assignment.</p>
          <Button asChild className="mt-5" variant="outline">
            <Link to="/teacher/classrooms">
              Create a classroom <ArrowRight />
            </Link>
          </Button>
        </Empty>
      )}
      <div className="section-title mt-10">
        <h2>Try a fictional class</h2>
        <Tag tone="blue">Demo assignments</Tag>
      </div>
      <p className="text-sm text-muted-foreground mb-5">
        Grade 7 two-step equations and Grade 10 literary interpretation. Fictional responses, the
        same teacher review workflow.
      </p>
      <DemoLinks />
    </>
  );
}
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="stat">
      <p className="value">{value}</p>
      <p className="label">{label}</p>
    </div>
  );
}
function AssignmentCard({ a, count }: { a: Workspace["assessments"][number]; count: number }) {
  return (
    <article className="assignment-card">
      <div className="flex gap-2">
        <Tag>{a.subject === "Mathematics" ? "Math" : a.subject}</Tag>
        <Tag tone="blue">{gradeLabel(a.grade)}</Tag>
      </div>
      <h3>{a.title}</h3>
      <p>{a.skill}</p>
      <div className="bottom">
        <span>
          {count} responses · {a.status}
        </span>
        <Button asChild variant="ghost" size="sm">
          <Link to="/teacher/assessments/$id" params={{ id: a.id }}>
            Open <ArrowRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
export function Classrooms({ id }: { id?: string }) {
  const w = useWorkspace(),
    { act, error, busy } = useAction();
  const [name, setName] = useState(""),
    [grade, setGrade] = useState(7),
    [subject, setSubject] = useState<"Math" | "English Language Arts">("Math"),
    [show, setShow] = useState(false);
  const c = id ? w.classes.find((c) => c.id === id) : undefined;
  return (
    <>
      <PageHeading
        title={c?.name ?? "Classrooms"}
        description={
          c
            ? `${gradeLabel(c.grade)} · ${c.subject} · ${c.term}`
            : "A place for your students, their assignments, and their next steps."
        }
        action={
          <Button onClick={() => setShow(!show)}>
            <Plus />
            Create classroom
          </Button>
        }
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {show && (
        <form
          className="panel grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act({ action: "class", name, grade, subject })) {
              setShow(false);
              setName("");
            }
          }}
        >
          <h2>New classroom</h2>
          <label>
            Class name
            <input value={name} minLength={2} required onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="form-grid">
            <label>
              Subject
              <select
                value={subject}
                onChange={(e) =>
                  setSubject(e.target.value === "Math" ? "Math" : "English Language Arts")
                }
              >
                <option>Math</option>
                <option>English Language Arts</option>
              </select>
            </label>
            <label>
              Grade
              <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          </div>
          <Button type="submit" disabled={busy}>
            Create classroom
          </Button>
        </form>
      )}
      {c ? (
        <>
          <section className="panel">
            <div className="flex justify-between flex-wrap gap-5">
              <div>
                <p className="eyebrow mb-2">Class invitation code</p>
                <h2 className="flex gap-4 items-center">
                  {c.invite_code}
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Copy invitation code"
                    aria-label="Copy invitation code"
                    onClick={() => void navigator.clipboard.writeText(c.invite_code)}
                  >
                    <Copy />
                  </Button>
                </h2>
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void act({ action: "archive", id: c.id, value: !c.archived })}
              >
                {c.archived ? "Restore classroom" : "Archive classroom"}
              </Button>
            </div>
          </section>
          <h2 className="mb-4">Assignments</h2>
          <div className="assignment-grid">
            {w.assessments
              .filter((a) => a.classroom_id === id)
              .map((a) => (
                <AssignmentCard
                  key={a.id}
                  a={a}
                  count={w.subs.filter((s) => s.assessment_id === a.id).length}
                />
              ))}
          </div>
          <h2 className="mt-8 mb-4">Students</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Joined</th>
                  <th>Record</th>
                </tr>
              </thead>
              <tbody>
                {w.members
                  .filter((m) => m.classroom_id === id)
                  .map((m) => (
                    <tr key={m.student_id}>
                      <td>
                        {w.profiles.find((p) => p.id === m.student_id)?.full_name ?? "Student"}
                      </td>
                      <td>{new Date(m.joined_at).toLocaleDateString()}</td>
                      <td>
                        <Link to="/teacher/students/$id" params={{ id: m.student_id }}>
                          View record →
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : w.classes.length ? (
        <div className="assignment-grid">
          {w.classes.map((c) => (
            <article className="assignment-card" key={c.id}>
              <Tag>{c.subject}</Tag>
              <h3>{c.name}</h3>
              <p>
                {gradeLabel(c.grade)} · {c.term} {c.archived ? "· Archived" : ""}
              </p>
              <div className="bottom">
                <span className="flex gap-2 items-center">
                  <Users size={14} />
                  {w.members.filter((m) => m.classroom_id === c.id).length} students
                </span>
                <Button variant="ghost" asChild>
                  <Link to="/teacher/classrooms/$id" params={{ id: c.id }}>
                    Open <ArrowRight />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="No classrooms yet">
          <p>Create one to invite your students.</p>
        </Empty>
      )}
    </>
  );
}
export function AssignmentBuilder() {
  const w = useWorkspace(),
    nav = useNavigate(),
    qc = useQueryClient(),
    save = useServerFn(createAssignment);
  const [subject, setSubject] = useState<"Math" | "English Language Arts">("Math"),
    [grade, setGrade] = useState(""),
    [title, setTitle] = useState(""),
    [skill, setSkill] = useState("Inverse operations"),
    [classroomId, setClassroomId] = useState(w.classes.find((c) => !c.archived)?.id ?? ""),
    [instructions, setInstructions] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  type Q = {
    type: "math" | "mc" | "short" | "explain";
    prompt: string;
    answerKey: string;
    passage: string;
    rubric: string;
    options: string;
  };
  const blank = (): Q => ({
    type: subject === "Math" ? "math" : "explain",
    prompt: "",
    answerKey: "",
    passage: "",
    rubric: "Claim\nTextual evidence\nReasoning",
    options: "",
  });
  const [questions, setQuestions] = useState<Q[]>([blank()]);
  function change(i: number, k: keyof Q, v: string) {
    setQuestions((q) => q.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  }
  return (
    <>
      <PageHeading
        title="New assignment"
        description="Start with a subject, grade, and the work you want to understand."
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const id = await save({
              data: {
                title,
                subject,
                grade: Number(grade),
                skill,
                classroomId,
                instructions,
                questions: questions.map((q, i) => ({
                  position: i,
                  type: q.type,
                  prompt: q.prompt,
                  answerKey: q.answerKey || null,
                  passage: q.passage,
                  rubric:
                    subject === "English Language Arts" ? q.rubric.split("\n").filter(Boolean) : [],
                  options: q.options.split("\n").filter(Boolean),
                })),
              },
            });
            await qc.invalidateQueries({ queryKey: ["workspace"] });
            void nav({ to: "/teacher/assessments/$id", params: { id } });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Assignment could not be saved");
          } finally {
            setBusy(false);
          }
        }}
      >
        <section className="panel">
          <h2>Assignment details</h2>
          <div className="form-grid">
            <label>
              Subject <span className="sr-only">required</span>
              <select
                required
                value={subject}
                onChange={(e) => {
                  const next = e.target.value === "Math" ? "Math" : "English Language Arts";
                  setSubject(next);
                  setSkill(next === "Math" ? "Inverse operations" : "Claims, evidence & reasoning");
                  setQuestions((q) =>
                    q.map((x) => ({ ...x, type: next === "Math" ? "math" : "explain" })),
                  );
                }}
              >
                <option>Math</option>
                <option>English Language Arts</option>
              </select>
            </label>
            <label>
              Grade level
              <select required value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value="">Choose grade</option>
                {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Classroom
              <select required value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
                <option value="">Choose classroom</option>
                {w.classes
                  .filter((c) => !c.archived)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Skill
              <input
                required
                minLength={2}
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
              />
            </label>
            <label className="md:col-span-2">
              Assignment title
              <input
                required
                minLength={2}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={subject === "Math" ? "Two-step equations" : "A claim worth supporting"}
              />
            </label>
            <label className="md:col-span-2">
              Instructions
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                maxLength={12000}
              />
            </label>
          </div>
        </section>
        {questions.map((q, i) => (
          <section className="panel grid gap-5" key={i}>
            <div className="flex justify-between items-center">
              <h2>Question {i + 1}</h2>
              {questions.length > 1 && (
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setQuestions((old) => old.filter((_, n) => n !== i))}
                >
                  Remove
                </Button>
              )}
            </div>
            <label>
              Question type
              <select value={q.type} onChange={(e) => change(i, "type", e.target.value)}>
                <option value="math">Equation</option>
                <option value="mc">Multiple choice</option>
                <option value="short">Short answer</option>
                <option value="explain">Written explanation</option>
              </select>
            </label>
            <label>
              {subject === "Math" ? "Question" : "Reading or writing prompt"}
              <textarea
                required
                value={q.prompt}
                onChange={(e) => change(i, "prompt", e.target.value)}
                maxLength={12000}
                placeholder={
                  subject === "Math"
                    ? "Solve 2x + 3 = 11."
                    : "How does the character’s decision reveal their attitude toward change?"
                }
              />
            </label>
            {q.type === "mc" && (
              <label>
                Options · one per line
                <textarea
                  value={q.options}
                  onChange={(e) => change(i, "options", e.target.value)}
                />
              </label>
            )}
            {subject === "English Language Arts" && (
              <>
                <label>
                  Source passage · optional
                  <textarea
                    value={q.passage}
                    onChange={(e) => change(i, "passage", e.target.value)}
                    maxLength={24000}
                  />
                </label>
                <label>
                  Rubric criteria · one per line
                  <textarea
                    value={q.rubric}
                    onChange={(e) => change(i, "rubric", e.target.value)}
                  />
                </label>
              </>
            )}
            <label>
              {subject === "Math" ? "Answer key" : "Model answer · optional, teacher-only"}
              <input
                required={q.type === "math" || q.type === "mc"}
                value={q.answerKey}
                onChange={(e) => change(i, "answerKey", e.target.value)}
              />
            </label>
          </section>
        ))}
        <div className="flex gap-3">
          <Button
            variant="outline"
            type="button"
            onClick={() => setQuestions((q) => [...q, blank()])}
          >
            <Plus />
            Add question
          </Button>
          <Button disabled={busy || !w.classes.length} type="submit">
            {busy ? "Saving…" : "Save draft assignment"} <ArrowRight />
          </Button>
        </div>
        {!w.classes.length && (
          <p className="notice mt-4">
            Create a classroom before saving an assignment.{" "}
            <Link to="/teacher/classrooms" className="underline">
              Open classrooms
            </Link>
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </>
  );
}
export function AssignmentPage({ id }: { id: string }) {
  const w = useWorkspace(),
    a = workspaceAssignment(w, id);
  return a ? (
    <AssignmentReview assignment={a} workspace={w} />
  ) : (
    <Empty title="Assignment not found">
      <p>It may belong to another teacher.</p>
    </Empty>
  );
}
export function Insights({ id }: { id?: string }) {
  const w = useWorkspace();
  const selected = id ? w.clusters.filter((c) => c.id === id) : w.clusters;
  return (
    <>
      <PageHeading
        title="Class insights"
        description="Suggested patterns, supporting responses, and a focused next step."
      />
      {!selected.length ? (
        <>
          <Empty title="No class insights yet">
            <p>Analyze an assignment’s responses to start your review.</p>
          </Empty>
          <div className="mt-8">
            <DemoLinks />
          </div>
        </>
      ) : (
        selected.map((c) => {
          const r = w.runs.find((r) => r.id === c.run_id),
            a = w.assessments.find((a) => a.id === r?.assessment_id);
          return (
            <section className="panel" key={c.id}>
              <div className="flex justify-between gap-4">
                <div>
                  <p className="eyebrow mb-2">
                    {a?.subject} · {gradeLabel(a?.grade)} · {a?.skill}
                  </p>
                  <h2>{c.title}</h2>
                </div>
                <Tag tone={c.status === "confirmed" ? "sage" : "amber"}>
                  {c.status.replace("_", " ")}
                </Tag>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">{c.rationale}</p>
              <p className="text-sm mt-3">
                {w.feedback.filter((f) => f.cluster_id === c.id).length} responses · {c.insight}
              </p>
              {a && (
                <Button asChild variant="outline" className="mt-5">
                  <Link to="/teacher/assessments/$id" params={{ id: a.id }}>
                    Review evidence & feedback <ArrowRight />
                  </Link>
                </Button>
              )}
            </section>
          );
        })
      )}
    </>
  );
}
export function FeedbackPage() {
  const w = useWorkspace(),
    { act, busy, error } = useAction();
  return (
    <>
      <PageHeading
        title="Feedback"
        description="Review and edit each draft. Approve first; share separately."
      />
      <div className="notice flex gap-2 items-center">
        <LockKeyhole size={15} />
        Students cannot see draft or unshared feedback.
      </div>
      {error && <p className="error">{error}</p>}
      {!w.feedback.length ? (
        <Empty title="No draft feedback yet">
          <p>Analyze student responses in an assignment.</p>
        </Empty>
      ) : (
        w.feedback.map((f) => (
          <FeedbackEditor
            key={`${f.id}-${f.updated_at}`}
            draft={{
              id: f.id,
              studentId: f.student_id,
              name: w.profiles.find((p) => p.id === f.student_id)?.full_name ?? "Student",
              body: f.body,
              nextStep: f.next_step ?? "",
              status: f.status,
              released: f.released_at !== null,
            }}
            confirmed={w.clusters.find((c) => c.id === f.cluster_id)?.status === "confirmed"}
            busy={busy}
            onSave={(body, next, status, share) =>
              void act({
                action: "feedback",
                id: f.id,
                body,
                nextStep: next,
                status: status as "draft" | "edited" | "approved" | "rejected",
                share,
              })
            }
          />
        ))
      )}
    </>
  );
}
export function LessonsPage() {
  const w = useWorkspace(),
    { act, error } = useAction();
  return (
    <>
      <PageHeading
        title="Mini-lessons"
        description="A small, focused reteach tied to the work you reviewed."
      />
      {error && <p className="error">{error}</p>}
      {w.clusters.filter((c) => c.status !== "rejected").map((c) => <VideoRecommendations key={c.id} clusterId={c.id} workspace={w} />)}
      <div className="assignment-grid">
        {w.lessons.map((l) => (
          <article className="assignment-card" key={l.id}>
            <Tag>{l.subject}</Tag>
            <h3>{l.title}</h3>
            <p>{l.objective}</p>
            <SavedLessonVideos lessonId={l.id} />
            <div className="bottom">
              <span>{l.minutes} minutes</span>
              <BookOpen size={18} />
            </div>
            {w.recs
              .filter((r) => r.lesson_id === l.id)
              .map((r) => (
                <div key={r.cluster_id} className="mt-4">
                  <Button
                    disabled={w.clusters.find((c) => c.id === r.cluster_id)?.status !== "confirmed"}
                    onClick={() =>
                      void act({ action: "lesson", clusterId: r.cluster_id, lessonId: l.id })
                    }
                  >
                    Approve & assign
                  </Button>
                </div>
              ))}
          </article>
        ))}
      </div>
    </>
  );
}
export function StudentRecord({ id }: { id: string }) {
  const w = useWorkspace(),
    p = w.profiles.find((p) => p.id === id);
  return (
    <>
      <PageHeading
        title={p?.full_name ?? "Student record"}
        description="Submitted work and teacher-approved next steps."
      />
      <div className="stats-grid">
        <Stat value={w.subs.filter((s) => s.student_id === id).length} label="Submissions" />
        <Stat
          value={w.feedback.filter((f) => f.student_id === id && f.released_at).length}
          label="Shared feedback"
        />
        <Stat
          value={w.progress.filter((p) => p.student_id === id && p.completed_at).length}
          label="Completed mini-lessons"
        />
      </div>
      {w.subs
        .filter((s) => s.student_id === id)
        .map((s) => (
          <section className="panel" key={s.id}>
            <h2>{w.assessments.find((a) => a.id === s.assessment_id)?.title}</h2>
            <p className="whitespace-pre-wrap">
              {Array.isArray(s.answers) ? s.answers.join("\n") : ""}
            </p>
            <Button variant="outline" asChild className="mt-4">
              <Link to="/teacher/assessments/$id" params={{ id: s.assessment_id }}>
                Open assignment
              </Link>
            </Button>
          </section>
        ))}
    </>
  );
}
