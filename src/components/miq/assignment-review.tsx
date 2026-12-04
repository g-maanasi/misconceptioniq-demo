import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Check,
  LockKeyhole,
  Send,
  RefreshCw,
  Lightbulb,
  BookOpen,
  Play,
  ArrowLeft,
  Download,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageHeading, Tag } from "./primitives";
import {
  analyzeAssignment,
  gradeLabel,
  type Assignment,
  type Draft,
  type Pattern,
} from "@/lib/miq";
import { mutateWorkspace, runAssessmentAnalysis, type Workspace } from "@/lib/app.functions";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { WorkImageGrading } from "./work-image-grading";
import { VideoRecommendations } from "./lesson-videos";
export function AssignmentReview({
  assignment: a,
  workspace: w,
}: {
  assignment: Assignment;
  workspace?: Workspace;
}) {
  const qc = useQueryClient(),
    mutate = useServerFn(mutateWorkspace),
    run = useServerFn(runAssessmentAnalysis);
  const [tab, setTab] = useState("responses"),
    [analyzed, setAnalyzed] = useState(false),
    [confirmed, setConfirmed] = useState(false),
    [assigned, setAssigned] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const computed = useMemo(() => analyzeAssignment(a), [a]);
  const [demoDrafts, setDemoDrafts] = useState(computed.drafts);
  const lastRun = w?.runs.find((r) => r.assessment_id === a.id);
  const assignmentRuns = w?.runs.filter((r) => r.assessment_id === a.id) ?? [];
  const liveClusters = w?.clusters.filter((c) => assignmentRuns.some((r) => r.id === c.run_id)) ?? [];
  const liveFeedback =
    w?.feedback.filter((f) => liveClusters.some((c) => c.id === f.cluster_id)) ?? [];
  const drafts: Draft[] = a.demo
    ? demoDrafts
    : liveFeedback.map((f) => ({
        id: f.id,
        clusterId: f.cluster_id ?? "",
        studentId: f.student_id,
        name: w?.profiles.find((p) => p.id === f.student_id)?.full_name ?? "Student",
        body: f.body,
        nextStep: f.next_step ?? "",
        status: f.status,
        released: f.released_at !== null,
      }));
  const hasAnalysis = a.demo ? analyzed : !!lastRun;
  const savedSummary = lastRun?.summary as { needsTeacherReview?: number } | undefined;
  const reviewCount = a.demo
    ? computed.review
    : (savedSummary?.needsTeacherReview ?? computed.review);
  async function action(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ["workspace"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Change could not be saved");
    } finally {
      setBusy(false);
    }
  }
  async function analyze() {
    if (a.demo) {
      setAnalyzed(true);
      setTab("insights");
      return;
    }
    await action(() => run({ data: a.id }));
    setTab("insights");
  }
  function saveDraft(d: Draft, body: string, nextStep: string, status: string, share: boolean) {
    if (a.demo) {
      setDemoDrafts((old) =>
        old.map((x) =>
          x.studentId === d.studentId ? { ...x, body, nextStep, status, released: share } : x,
        ),
      );
      return;
    }
    if (!d.id) return;
    void action(() =>
      mutate({
        data: {
          action: "feedback",
          id: d.id ?? "",
          body,
          nextStep,
          status: status as "draft" | "edited" | "approved" | "rejected",
          share,
        },
      }),
    );
  }
  const patterns: Pattern[] = a.demo
    ? computed.patterns
    : liveClusters.map((c) => ({
        family: c.family,
        title: c.title,
        insight: c.insight,
        rationale: c.rationale,
        members: (w?.evidenceMembers ?? [])
          .filter((m) => m.cluster_id === c.id)
          .map((m) => ({
            studentId: m.student_id,
            evidence: Array.isArray(m.evidence) ? m.evidence : [],
          })),
      }));
  return (
    <>
      <div className="mb-5 text-xs text-muted-foreground">
        <Link to={a.demo ? "/" : "/teacher"} className="inline-flex items-center gap-2">
          <ArrowLeft size={13} />
          {a.demo ? "Back to website" : "Assignments"}
        </Link>
      </div>
      <PageHeading
        eyebrow={a.demo ? "Fictional demo assignment" : "Assignment"}
        title={a.title}
        description={`${gradeLabel(a.grade)} · ${a.subject} · ${a.skill}`}
        action={
          <div className="flex gap-2">
            <Tag tone={a.status === "draft" ? "amber" : "sage"}>
              {a.status === "draft" ? "Draft" : "Published"}
            </Tag>
            {!a.demo && a.status === "draft" && (
              <Button
                disabled={busy}
                onClick={() => void action(() => mutate({ data: { action: "publish", id: a.id } }))}
              >
                <Send />
                Publish
              </Button>
            )}
            <Button disabled={busy || a.responses.length === 0} onClick={() => void analyze()}>
              <Play />
              {busy ? "Analyzing…" : hasAnalysis ? "Run analysis again" : "Analyze responses"}
            </Button>
          </div>
        }
      />
      {a.grade == null && !a.demo && (
        <div className="notice flex gap-3 items-center">
          <span>Grade unspecified. Set a grade without changing existing responses.</span>
          <select
            aria-label="Set legacy assignment grade"
            className="max-w-32"
            defaultValue=""
            onChange={(e) =>
              void action(() =>
                mutate({ data: { action: "grade", id: a.id, grade: Number(e.target.value) } }),
              )
            }
          >
            <option value="" disabled>
              Choose grade
            </option>
            {[6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
      )}
      <div className="stats-grid">
        <div className="stat">
          <span className="value">{a.responses.length}</span>
          <p className="label">Submitted responses</p>
        </div>
        <div className="stat">
          <span className="value">{hasAnalysis ? patterns.length : "—"}</span>
          <p className="label">Suggested patterns</p>
        </div>
        <div className="stat">
          <span className="value">{hasAnalysis ? reviewCount : "—"}</span>
          <p className="label">For teacher review</p>
        </div>
      </div>
      <div className="tabs-row" role="tablist" aria-label="Assignment review">
        {[
          ["responses", "Student responses"],
          ["insights", "Class insights"],
          ["feedback", "Draft feedback"],
          ["reteach", "Suggested reteach"],
        ].map(([id, label]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id ?? "responses")}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {a.subject === "English Language Arts" && (
        <div className="notice">
          <strong>{a.demo ? "Sample analysis. " : "Teacher review. "}</strong>
          {computed.note}
        </div>
      )}
      {tab === "responses" && (
        <>
          <section className="panel">
            <p className="eyebrow mb-2">Assignment prompt</p>
            {a.questions.map((q) => (
              <div key={q.position} className="mb-5">
                <h3>{q.prompt}</h3>
                {q.passage && (
                  <blockquote className="text-sm text-muted-foreground border-l-2 border-sage pl-4 my-5 leading-7">
                    {q.passage}
                  </blockquote>
                )}
                {q.rubric && q.rubric.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {q.rubric.map((r) => (
                      <Tag key={r} tone="blue">
                        {r}
                      </Tag>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
          {!a.demo && w && <WorkImageGrading key={a.id} assignment={a} workspace={w} />}
          <div className="section-title">
            <h2>Student responses</h2>
            <Tag tone="blue">{a.demo ? "Fictional students" : "Submitted work"}</Tag>
          </div>
          {a.responses.length === 0 ? (
            <div className="empty-state">
              No responses yet. Publish the assignment and share the class code.
            </div>
          ) : (
            a.responses.map((s, index) => (
              <div className="response-row" key={s.id}>
                <div>
                  <h3>{s.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Response {String(index + 1).padStart(2, "0")}
                  </p>
                </div>
                <div>
                  {a.questions.map((q) => (
                    <div key={q.position} className="mb-4">
                      {a.questions.length > 1 && (
                        <p className="eyebrow mb-2">
                          Question {q.position + 1} · {q.prompt}
                        </p>
                      )}
                      {a.subject === "English Language Arts" ? (
                        <p className="leading-7 text-sm">{s.answers?.[q.position] ?? s.answer}</p>
                      ) : (
                        <pre>
                          {s.works?.[q.position] || s.answers?.[q.position] || s.work || s.answer}
                        </pre>
                      )}
                    </div>
                  ))}
                  {!s.work && a.subject !== "English Language Arts" && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Final answer only · no shown work
                    </p>
                  )}
                </div>
                <div>
                  <Tag tone={s.id === "riley" ? "amber" : "blue"}>
                    {s.id === "riley" ? "Teacher review" : "Submitted"}
                  </Tag>
                  {!a.demo && w && (
                    <select
                      className="mt-3 text-xs"
                      aria-label={`Teacher mark for ${s.name}`}
                      defaultValue=""
                      onChange={(e) => {
                        const sub = w.subs.find(
                          (x) => x.student_id === s.id && x.assessment_id === a.id,
                        );
                        if (sub)
                          void action(() =>
                            mutate({
                              data: {
                                action: "mark",
                                id: sub.id,
                                marks: [e.target.value === "correct"],
                              },
                            }),
                          );
                      }}
                    >
                      <option value="" disabled>
                        Review response
                      </option>
                      <option value="correct">Correct</option>
                      <option value="incorrect">Needs work</option>
                    </select>
                  )}
                </div>
              </div>
            ))
          )}
          <div className="mt-6">
            <Button onClick={() => void analyze()} disabled={busy || a.responses.length === 0}>
              <Lightbulb />
              Review patterns <span aria-hidden="true">→</span>
            </Button>
          </div>
          {!a.demo && (
            <CsvImport
              assignment={a}
              onImport={(rows) =>
                void action(() => mutate({ data: { action: "import", id: a.id, rows } }))
              }
            />
          )}
        </>
      )}
      {tab === "insights" &&
        (!hasAnalysis ? (
          <StartAnalysis onClick={() => void analyze()} />
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm text-muted-foreground">
                {computed.engine} · Suggestions require your review
              </p>
              <Tag tone="amber">
                {a.demo ? (confirmed ? "Confirmed" : "Pending review") : "Latest analysis"}
              </Tag>
            </div>
            {patterns.map((p, i) => {
              const live = liveClusters[i];
              const isConfirmed = a.demo ? confirmed : live?.status === "confirmed";
              return (
                <section className="panel" key={p.family}>
                  <div className="flex justify-between gap-4 items-start">
                    <div>
                      <p className="eyebrow mb-2">
                        {a.subject} · {gradeLabel(a.grade)} · {a.skill}
                      </p>
                      <h2>{p.title}</h2>
                    </div>
                    <Tag>{p.members.length} responses</Tag>
                  </div>
                  <p className="text-sm leading-7 text-muted-foreground">{p.rationale}</p>
                  <div className="grid gap-4 mt-5">
                    {(a.demo
                      ? p.members.map((m) => m.studentId)
                      : drafts.filter((d) => d.clusterId === live?.id).map((d) => d.studentId)
                    ).map((id) => {
                      const s = a.responses.find((r) => r.id === id);
                      return (
                        <div className="border-l-2 border-sage pl-4 text-sm" key={id}>
                          <strong>{s?.name}</strong>
                          <p className="mt-2 leading-6 whitespace-pre-wrap">“{(p.members.find((m) => m.studentId === id)?.evidence[0] as { answer?: string } | undefined)?.answer || s?.work || s?.answer}”</p>
                          {p.members
                            .find((m) => m.studentId === id)
                            ?.evidence.map((raw, n) => {
                              const ev = raw as { description?: string; answer?: string };
                              return (
                                <p key={n} className="mt-2 text-xs text-muted-foreground leading-6">
                                  {ev.description}
                                </p>
                              );
                            })}
                        </div>
                      );
                    })}
                  </div>
                  <label className="mt-5">
                    Teacher insight
                    <textarea defaultValue={p.insight} id={`insight-${i}`} />
                  </label>
                  <div className="mt-5 flex gap-3 flex-wrap">
                    <Button
                      disabled={busy || isConfirmed}
                      onClick={() => {
                        if (a.demo) setConfirmed(true);
                        else if (live) {
                          const input = document.getElementById(`insight-${i}`);
                          void action(() =>
                            mutate({
                              data: {
                                action: "cluster",
                                id: live.id,
                                status: "confirmed",
                                insight:
                                  input instanceof HTMLTextAreaElement ? input.value : p.insight,
                                shared: false,
                              },
                            }),
                          );
                        }
                      }}
                    >
                      <Check />
                      {isConfirmed ? "Pattern confirmed" : "Confirm pattern"}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        if (a.demo) {
                          setConfirmed(false);
                          setDemoDrafts([]);
                        } else if (live)
                          void action(() =>
                            mutate({
                              data: {
                                action: "cluster",
                                id: live.id,
                                status: "rejected",
                                insight: p.insight,
                                shared: false,
                              },
                            }),
                          );
                      }}
                    >
                      Reject suggestion
                    </Button>
                    <Button variant="ghost" onClick={() => setTab("feedback")}>
                      Review draft feedback →
                    </Button>
                  </div>
                </section>
              );
            })}
            {patterns.length === 0 && (
              <div className="empty-state">
                Insufficient evidence to identify a recurring misconception. Review individual
                responses.
              </div>
            )}
            <div className="notice">
              <strong>Suggested next step: </strong>
              {a.subject === "Math"
                ? "Practice undoing the constant, then dividing by the coefficient."
                : "Connect a specific quotation to an arguable claim with reasoning."}
            </div>
          </>
        ))}
      {tab === "feedback" &&
        (!hasAnalysis ? (
          <StartAnalysis onClick={() => void analyze()} />
        ) : (
          <>
            <div className="flex gap-2 items-center mb-5 text-xs text-muted-foreground">
              <LockKeyhole size={14} />
              Draft feedback is private. Approve first; share separately.
            </div>
            {drafts.length === 0 && (
              <div className="empty-state">
                No evidence-backed feedback drafts. Review the responses first.
              </div>
            )}
            {drafts.map((d) => (
              <FeedbackEditor
                key={d.id ?? d.studentId}
                draft={d}
                confirmed={
                  a.demo
                    ? confirmed
                    : liveClusters.find((c) => c.id === d.clusterId)?.status === "confirmed"
                }
                busy={busy}
                onSave={(body, next, status, share) => saveDraft(d, body, next, status, share)}
              />
            ))}
          </>
        ))}
      {tab === "reteach" &&
        (!hasAnalysis ? (
          <StartAnalysis onClick={() => void analyze()} />
        ) : (
          <>
            <section className="panel">
              <Tag tone="blue">
                <BookOpen size={12} />
                {a.subject === "Math" ? "8" : "10"} minute mini-lesson
              </Tag>
              <h2 className="mt-5">{computed.reteach}</h2>
              <p className="text-sm leading-7 text-muted-foreground">
                {a.subject === "Math"
                  ? "Model two inverse operations with a balance: subtract the constant from both sides, then divide both sides by the coefficient. Ask students to check their solution in the original equation."
                  : "Model a claim, highlight a supporting quotation, and write a sentence that explains how the quotation supports the interpretation. Compare two valid readings of the same detail."}
              </p>
              <ol className="list-decimal pl-5 mt-5 space-y-3 text-sm">
                {(a.subject === "Math"
                  ? [
                      "Notice the first step that changes the equation.",
                      "Undo + 3 by subtracting 3 from both sides.",
                      "Undo × 2 by dividing both sides by 2.",
                      "Try 3x + 5 = 20 and check the result.",
                    ]
                  : [
                      "State a defensible interpretation of Mara’s choice.",
                      "Select a detail from the passage.",
                      "Explain the connection: “This suggests… because…”.",
                      "Discuss a different plausible interpretation.",
                    ]
                ).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <div className="mt-7">
                <Button
                  disabled={
                    busy ||
                    assigned ||
                    (a.demo ? !confirmed : liveClusters.every((c) => c.status !== "confirmed"))
                  }
                  onClick={() => {
                    if (a.demo) setAssigned(true);
                    else {
                      const cl = liveClusters.find((c) => c.status === "confirmed");
                      if (cl)
                        void action(() =>
                          mutate({
                            data: {
                              action: "lesson",
                              clusterId: cl.id,
                              lessonId: "inverse-operations",
                            },
                          }),
                        );
                    }
                  }}
                >
                  <Check />
                  {assigned ? "Mini-lesson assigned" : "Approve & assign mini-lesson"}
                </Button>
                <p className="text-xs text-muted-foreground mt-3">
                  Confirm the pattern before assigning. {a.demo ? "Demo assignment only." : ""}
                </p>
              </div>
            </section>
            {!a.demo && w && liveClusters.map((c) => <VideoRecommendations key={c.id} clusterId={c.id} workspace={w} />)}
          </>
        ))}
      {a.demo && (
        <div className="mt-8 flex justify-between items-center border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">
            Fictional students · No feedback is sent to real accounts
          </p>
          <Button
            variant="ghost"
            onClick={() => {
              setAnalyzed(false);
              setConfirmed(false);
              setAssigned(false);
              setDemoDrafts(computed.drafts);
              setTab("responses");
            }}
          >
            <RefreshCw />
            Reset demo
          </Button>
        </div>
      )}
    </>
  );
}
function StartAnalysis({ onClick }: { onClick: () => void }) {
  return (
    <div className="empty-state">
      <Lightbulb className="mx-auto mb-4 text-sage" />
      <h2>Start with the responses</h2>
      <p className="text-sm text-muted-foreground my-4">
        Run the checks to review suggested patterns, draft feedback, and a focused reteach.
      </p>
      <Button onClick={onClick}>Analyze responses</Button>
    </div>
  );
}
export function FeedbackEditor({
  draft: d,
  confirmed,
  busy = false,
  onSave,
}: {
  draft: Draft;
  confirmed: boolean;
  busy?: boolean;
  onSave: (body: string, next: string, status: string, share: boolean) => void;
}) {
  const [body, setBody] = useState(d.body),
    [next, setNext] = useState(d.nextStep);
  return (
    <div className="draft-card">
      <div className="flex justify-between items-center gap-3">
        <h3>{d.name}</h3>
        <Tag tone={d.released ? "sage" : "amber"}>
          {d.released
            ? "Shared"
            : d.status === "approved"
              ? "Approved · private"
              : d.status === "edited"
                ? "Edited · private"
                : "Draft · private"}
        </Tag>
      </div>
      <label className="mt-3">
        Feedback
        <textarea
          aria-label={`Feedback for ${d.name}`}
          value={body}
          maxLength={4000}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <label>
        Next step
        <input value={next} onChange={(e) => setNext(e.target.value)} maxLength={2000} />
      </label>
      <div className="draft-footer mt-5">
        <span className="text-xs text-muted-foreground flex gap-1 items-center">
          <LockKeyhole size={12} />
          {d.released ? "Visible to this student" : "Only you can see this feedback"}
        </span>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            disabled={busy || !body.trim()}
            onClick={() => onSave(body, next, "edited", false)}
          >
            Save edits
          </Button>
          <Button
            variant="secondary"
            disabled={busy || !confirmed || !body.trim()}
            onClick={() => onSave(body, next, "approved", false)}
          >
            <Check />
            Approve
          </Button>
          <Button
            disabled={busy || d.status !== "approved" || !confirmed}
            onClick={() => onSave(body, next, "approved", !d.released)}
          >
            <Send />
            {d.released ? "Withdraw" : "Share"}
          </Button>
        </div>
      </div>
      {!confirmed && (
        <p className="text-xs text-muted-foreground mt-4">
          Confirm the pattern in Class insights before approving.
        </p>
      )}
    </div>
  );
}
function CsvImport({
  assignment,
  onImport,
}: {
  assignment: Assignment;
  onImport: (rows: { studentId: string; answers: string[]; work: string[] }[]) => void;
}) {
  const [rows, setRows] = useState<{ studentId: string; answers: string[]; work: string[] }[]>([]),
    [message, setMessage] = useState("");
  return (
    <section className="panel mt-8">
      <h3>Import CSV responses</h3>
      <p className="text-xs text-muted-foreground mt-2 mb-4">
        Columns: student_id, answer, work. Students must be enrolled in this assignment’s class. One
        submission per student.
      </p>
      <input
        aria-label="Import response CSV"
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > 500000) {
            setMessage("CSV must be below 500 KB.");
            return;
          }
          try {
            const { parseCsv } = await import("@/lib/csv");
            setRows(parseCsv(await file.text()));
            setMessage("Review the preview before importing.");
          } catch (err) {
            setMessage(err instanceof Error ? err.message : "Invalid CSV");
          }
        }}
      />
      {message && <p className="text-sm mt-3">{message}</p>}
      {rows.length > 0 && (
        <>
          <div className="table-wrap mt-4">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Answer</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 10).map((r) => (
                  <tr key={r.studentId}>
                    <td>{r.studentId}</td>
                    <td>{r.answers[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            className="mt-4"
            disabled={assignment.status !== "published"}
            onClick={() => onImport(rows)}
          >
            <Download />
            Import {rows.length} responses
          </Button>
        </>
      )}
    </section>
  );
}
