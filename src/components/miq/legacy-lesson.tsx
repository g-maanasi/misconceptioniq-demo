import { useState } from "react";
import { Button } from "@/components/ui/button";
import { classify } from "@/lib/engine/math";
export type PracticeQuestion = {
  type: "mc" | "math";
  q: string;
  options?: string[];
  answer: string;
  hint: string;
};
export type LegacyContent = {
  explain: string;
  examples: { p: string; steps: string[] }[];
  guided: PracticeQuestion[];
  independent: PracticeQuestion[];
};
const stages = [
  ["explain", "Short explanation"],
  ["examples", "Worked examples"],
  ["guided", "Guided practice"],
  ["independent", "Independent questions"],
] as const;
export function LegacyLesson({
  content,
  initialAnswers,
  initialSteps,
  initialComplete,
  onSave,
}: {
  content: LegacyContent;
  initialAnswers: Record<string, string>;
  initialSteps: Record<string, boolean>;
  initialComplete: boolean;
  onSave: (
    answers: Record<string, string>,
    steps: Record<string, boolean>,
    complete: boolean,
  ) => Promise<boolean>;
}) {
  const [stage, setStage] = useState(0),
    [answers, setAnswers] = useState(initialAnswers),
    [steps, setSteps] = useState(initialSteps),
    [checked, setChecked] = useState(false),
    [complete, setComplete] = useState(initialComplete),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const current = stages[stage] ?? stages[0];
  const key = current[0],
    questions =
      key === "guided" ? content.guided : key === "independent" ? content.independent : [];
  async function next() {
    setBusy(true);
    const nextSteps = { ...steps, [key]: true };
    const done = stage === 3;
    const saved = await onSave(answers, nextSteps, done);
    if (saved) {
      setSteps(nextSteps);
      setChecked(false);
      if (done) {
        setComplete(true);
        setMessage("Mini-lesson completed.");
      } else setStage(stage + 1);
    } else setMessage("Progress could not be saved. Please retry.");
    setBusy(false);
  }
  return (
    <>
      <div className="tabs-row" aria-label="Mini-lesson stages">
        {stages.map(([id, title], i) => (
          <Button
            key={id}
            aria-current={stage === i ? "step" : undefined}
            onClick={() => {
              setStage(i);
              setChecked(false);
            }}
          >
            {steps[id] ? "✓ " : ""}
            {title}
          </Button>
        ))}
      </div>
      <section className="panel">
        <h2>{current[1]}</h2>
        {key === "explain" && <p className="leading-8">{content.explain}</p>}
        {key === "examples" &&
          content.examples.map((e) => (
            <div className="border-b border-border py-5 last:border-0" key={e.p}>
              <h3>{e.p}</h3>
              <ol className="list-decimal pl-5 mt-3 text-sm space-y-3">
                {e.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          ))}
        {questions.map((q, i) => {
          const name = `${key}${i}`,
            answer = answers[name] ?? "",
            correct =
              q.type === "mc"
                ? answer === q.answer
                : classify(q.q, q.answer, answer).kind === "correct";
          return (
            <fieldset className="py-5 border-b border-border last:border-0" key={name}>
              <legend className="font-medium">{q.q}</legend>
              {q.type === "mc" ? (
                <select
                  aria-label={`Answer to question ${i + 1}`}
                  value={answer}
                  onChange={(e) => setAnswers((old) => ({ ...old, [name]: e.target.value }))}
                >
                  <option value="">Choose answer</option>
                  {q.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  aria-label={`Answer to question ${i + 1}`}
                  value={answer}
                  onChange={(e) => setAnswers((old) => ({ ...old, [name]: e.target.value }))}
                />
              )}
              <p className="text-xs text-muted-foreground mt-3" aria-live="polite">
                {checked
                  ? correct
                    ? "✓ Nice work!"
                    : `Not quite yet. Hint: ${q.hint}`
                  : key === "guided"
                    ? `Hint: ${q.hint}`
                    : ""}
              </p>
            </fieldset>
          );
        })}
        {questions.length > 0 && (
          <Button variant="secondary" onClick={() => setChecked(true)}>
            Check answers
          </Button>
        )}
      </section>
      <div className="flex justify-between gap-4">
        <Button
          variant="outline"
          disabled={stage === 0}
          onClick={() => setStage((n) => Math.max(0, n - 1))}
        >
          ← Back
        </Button>
        <Button disabled={busy || (complete && stage === 3)} onClick={() => void next()}>
          {complete && stage === 3
            ? "Completed"
            : stage === 3
              ? "Mark lesson complete"
              : "Done, next step →"}
        </Button>
      </div>
      {message && (
        <p className="notice mt-5" role="status">
          {message}
        </p>
      )}
    </>
  );
}
