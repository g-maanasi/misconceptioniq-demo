import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { mutateWorkspace, workspaceAssignment } from "@/lib/app.functions";
import { useWorkspace } from "./workspace-pages";
import { PageHeading, Tag, Empty } from "./primitives";
import { gradeLabel } from "@/lib/miq";
import { LegacyLesson, type LegacyContent } from "./legacy-lesson";
export function StudentOverview() {
  const w = useWorkspace(),
    mutate = useServerFn(mutateWorkspace),
    qc = useQueryClient();
  const [code, setCode] = useState(""),
    [error, setError] = useState("");
  return (
    <>
      <PageHeading
        title="Your assignments"
        description="A place to start, keep working, and find your next step."
      />
      <form
        className="panel flex flex-wrap gap-4 items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await mutate({ data: { action: "join", code } });
            setCode("");
            setError("");
            await qc.invalidateQueries({ queryKey: ["workspace"] });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not join class");
          }
        }}
      >
        <label className="flex-1 min-w-40">
          Class invitation code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="MIQ-ABC123"
          />
        </label>
        <Button type="submit">Join class</Button>
        {error && <p className="error w-full">{error}</p>}
      </form>
      {w.assessments.length ? (
        <div className="assignment-grid">
          {w.assessments.map((a) => {
            const submitted = w.subs.some((s) => s.assessment_id === a.id);
            return (
              <article className="assignment-card" key={a.id}>
                <div className="flex gap-2">
                  <Tag>{a.subject}</Tag>
                  <Tag tone="blue">{gradeLabel(a.grade)}</Tag>
                </div>
                <h3>{a.title}</h3>
                <p>{a.instructions}</p>
                <div className="bottom">
                  <span>
                    {submitted
                      ? "Submitted"
                      : w.drafts.some((d) => d.assessment_id === a.id)
                        ? "Draft saved"
                        : "Ready to start"}
                  </span>
                  <Button asChild>
                    <Link to="/student/assignments/$id" params={{ id: a.id }}>
                      {submitted ? "Review work" : "Open assignment"} →
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty title="No assignments yet">
          <p>Join your class using the code from your teacher.</p>
        </Empty>
      )}
      <h2 className="mt-8 mb-5">Assigned mini-lessons</h2>
      <div className="assignment-grid">
        {w.assigned.map((a) => {
          const l = w.lessons.find((l) => l.id === a.lesson_id);
          return (
            <article className="assignment-card" key={a.lesson_id}>
              <h3>{l?.title}</h3>
              <p>{l?.objective}</p>
              <Button asChild className="mt-4">
                <Link to="/student/lessons/$id" params={{ id: a.lesson_id }}>
                  Open mini-lesson
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
    </>
  );
}
export function StudentAssignment({
  id,
  submittedPage = false,
}: {
  id: string;
  submittedPage?: boolean;
}) {
  const w = useWorkspace(),
    a = workspaceAssignment(w, id),
    sub = w.subs.find((s) => s.assessment_id === id),
    draft = w.drafts.find((d) => d.assessment_id === id);
  const getStrings = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const [answers, setAnswers] = useState<string[]>(getStrings(sub?.answers ?? draft?.answers)),
    [work, setWork] = useState<string[]>(getStrings(sub?.work ?? draft?.work)),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const dirty = useRef(false),
    revision = useRef(0);
  const mutate = useServerFn(mutateWorkspace),
    nav = useNavigate(),
    qc = useQueryClient();
  const blocked = !!sub || submittedPage;
  useEffect(() => {
    if (!dirty.current || blocked) return;
    const n = revision.current;
    const timer = setTimeout(() => {
      setStatus("Saving…");
      void mutate({ data: { action: "draft", id, answers, work } })
        .then(() => {
          if (n === revision.current) {
            dirty.current = false;
            setStatus("Draft saved");
          }
        })
        .catch(() =>
          setStatus("Save failed. Your work is still on this page. Retry before leaving."),
        );
    }, 800);
    return () => clearTimeout(timer);
  }, [id, answers, work, mutate, blocked]);
  function update(i: number, v: string, field: "answer" | "work") {
    dirty.current = true;
    revision.current++;
    const setter = field === "answer" ? setAnswers : setWork;
    setter((old) => {
      const next = [...old];
      next[i] = v;
      return next;
    });
  }
  if (!a) return <Empty title="Assignment not found" />;
  return (
    <>
      <PageHeading
        title={blocked ? "Your submitted work" : a.title}
        description={`${gradeLabel(a.grade)} · ${a.subject} · ${a.skill}`}
      />
      {blocked && (
        <div className="notice">
          Your response has been submitted. Your teacher will review it before sharing feedback.
        </div>
      )}
      <p className="mb-5 text-sm text-muted-foreground">{a.instructions}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await mutate({ data: { action: "draft", id, answers, work } });
            await mutate({ data: { action: "submit", id, answers, work } });
            await qc.invalidateQueries({ queryKey: ["workspace"] });
            void nav({ to: "/student/assignments/$id/submitted", params: { id } });
          } catch (err) {
            setStatus(
              err instanceof Error ? err.message : "Submit failed. Your work is still here.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {a.questions.map((q) => (
          <section className="panel" key={q.position}>
            <p className="eyebrow mb-3">Question {q.position + 1}</p>
            <h2>{q.prompt}</h2>
            {q.passage && (
              <blockquote className="border-l-2 border-sage pl-4 text-sm leading-7 my-5">
                {q.passage}
              </blockquote>
            )}
            {q.rubric && (
              <div className="flex flex-wrap gap-2 mb-5">
                {q.rubric.map((r) => (
                  <Tag key={r}>{r}</Tag>
                ))}
              </div>
            )}
            <label>
              Your response
              {q.type === "mc" ? (
                <select
                  disabled={blocked}
                  required
                  value={answers[q.position] ?? ""}
                  onChange={(e) => update(q.position, e.target.value, "answer")}
                >
                  <option value="">Choose answer</option>
                  {q.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <textarea
                  disabled={blocked}
                  required
                  value={answers[q.position] ?? ""}
                  maxLength={24000}
                  onChange={(e) => update(q.position, e.target.value, "answer")}
                />
              )}
            </label>
            {a.subject !== "English Language Arts" && (
              <label className="mt-5">
                Show your work
                <textarea
                  disabled={blocked}
                  value={work[q.position] ?? ""}
                  maxLength={24000}
                  onChange={(e) => update(q.position, e.target.value, "work")}
                />
              </label>
            )}
          </section>
        ))}
        {!blocked && (
          <div className="flex flex-wrap gap-4 items-center">
            <Button type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Review & submit"}
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() =>
                void mutate({ data: { action: "draft", id, answers, work } })
                  .then(() => setStatus("Draft saved"))
                  .catch(() => setStatus("Save failed. Please retry."))
              }
            >
              Save draft
            </Button>
            <p role="status" className="text-sm text-muted-foreground">
              {status}
            </p>
          </div>
        )}
      </form>
    </>
  );
}
export function StudentFeedback() {
  const w = useWorkspace();
  return (
    <>
      <PageHeading
        title="Your feedback"
        description="Reviewed, approved, and shared by your teacher."
      />
      {w.feedback.length ? (
        w.feedback.map((f) => (
          <section className="panel" key={f.id}>
            <Tag>Teacher-approved</Tag>
            <p className="text-base leading-8 mt-5">{f.body}</p>
            {f.next_step && (
              <p className="text-sm mt-5">
                <strong>Next step: </strong>
                {f.next_step}
              </p>
            )}
          </section>
        ))
      ) : (
        <Empty title="No shared feedback yet">
          <p>Your teacher’s drafts stay private until they’re approved and shared.</p>
        </Empty>
      )}
    </>
  );
}
export function StudentGaps() {
  const w = useWorkspace();
  return (
    <>
      <PageHeading
        title="Your learning goals"
        description="A focused next step, shared by your teacher."
      />
      {w.gaps.length ? (
        w.gaps.map((g) => (
          <section className="panel" key={g.id}>
            <h2>{g.title}</h2>
            <p>{g.assessment_title}</p>
          </section>
        ))
      ) : (
        <Empty title="No shared learning goals yet" />
      )}
    </>
  );
}
export function StudentProgress() {
  const w = useWorkspace();
  return (
    <>
      <PageHeading
        title="Your progress"
        description="Assignments completed and mini-lessons practiced."
      />
      <div className="stats-grid">
        <div className="stat">
          <p className="value">{w.subs.length}</p>
          <p className="label">Assignments submitted</p>
        </div>
        <div className="stat">
          <p className="value">{w.progress.filter((p) => p.completed_at).length}</p>
          <p className="label">Mini-lessons completed</p>
        </div>
        <div className="stat">
          <p className="value">{w.feedback.length}</p>
          <p className="label">Teacher feedback received</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Completion reflects your work and practice, not a measured mastery score.
      </p>
    </>
  );
}
export function StudentLesson({ id }: { id: string }) {
  const w = useWorkspace(),
    l = w.lessons.find((l) => l.id === id),
    allowed = w.assigned.some((a) => a.lesson_id === id),
    mutate = useServerFn(mutateWorkspace),
    qc = useQueryClient();
  const [answer, setAnswer] = useState(""),
    [status, setStatus] = useState("");
  if (!l || !allowed) return <Empty title="Mini-lesson not assigned" />;
  const content = l.content as { steps?: string[]; practice?: string; explain?: string };
  const progress = w.progress.find((p) => p.lesson_id === id);
  if (content.explain) {
    return (
      <>
        <PageHeading title={l.title} description={l.objective} />
        <LegacyLesson
          content={l.content as LegacyContent}
          initialAnswers={(progress?.answers ?? {}) as Record<string, string>}
          initialSteps={(progress?.steps_done ?? {}) as Record<string, boolean>}
          initialComplete={!!progress?.completed_at}
          onSave={async (answers, steps, complete) => {
            try {
              await mutate({
                data: { action: "progress", lessonId: id, answer: "", answers, steps, complete },
              });
              await qc.invalidateQueries({ queryKey: ["workspace"] });
              return true;
            } catch {
              return false;
            }
          }}
        />
      </>
    );
  }
  return (
    <>
      <PageHeading title={l.title} description={l.objective} />
      <section className="panel">
        <Tag>
          {l.minutes} minutes · {l.subject}
        </Tag>
        <ol className="list-decimal pl-5 mt-5 space-y-5 leading-7">
          {content.steps?.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await mutate({ data: { action: "progress", lessonId: id, answer, complete: true } });
            await qc.invalidateQueries({ queryKey: ["workspace"] });
            setStatus("Mini-lesson completed. Your teacher can review your practice.");
          } catch {
            setStatus("Could not save. Please retry.");
          }
        }}
      >
        <label>
          {content.practice ?? "What did you practice?"}
          <textarea required value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        <Button type="submit" className="mt-5">
          Complete mini-lesson
        </Button>
        {status && (
          <p className="notice mt-4" role="status">
            {status}
          </p>
        )}
      </form>
    </>
  );
}
