import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  LockKeyhole,
  Sparkles,
  Users,
} from "lucide-react";
import { PublicShell, Tag } from "@/components/miq/primitives";
import { metadata } from "@/lib/miq";
export const Route = createFileRoute("/")({
  head: () =>
    metadata(
      "Small mistakes. Meaningful insights.",
      "See where students get stuck in grades 6–12 Math and English Language Arts. Review student work, approve feedback, and plan a focused reteach.",
    ),
  component: Home,
});
function Home() {
  const [subject, setSubject] = useState<"math" | "ela">("math");
  const mathRef = useRef<HTMLButtonElement>(null);
  const elaRef = useRef<HTMLButtonElement>(null);
  const ela = subject === "ela";
  return (
    <PublicShell>
      <main>
        <section className="page-width home-intro">
          <Tag>Grades 6–12 · Math & English Language Arts</Tag>
          <h1>
            Small mistakes.
            <br />
            <span>Meaningful insights.</span>
          </h1>
          <p>
            See where students get stuck in math and English. Review patterns across student work,
            give feedback tied to each response, and plan a focused reteach.
          </p>
          <div className="home-ctas">
            <Button size="lg" asChild>
              <Link to="/signup">
                Start with your class <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/demo/$subject" params={{ subject }}>
                Explore a teacher demo <ArrowUpRightIcon />
              </Link>
            </Button>
          </div>
          <div className="home-note">
            <LockKeyhole size={12} /> Teacher-reviewed. Student-centered. Always.
          </div>
        </section>
        <section className="page-width example-band" aria-label="Student work example">
          <div className="example-toolbar">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles size={15} className="text-sage" /> Different responses. A clearer next step.
            </div>
            <div
              className="subject-tabs"
              role="tablist"
              aria-label="Example subject"
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
                  e.preventDefault();
                  const next =
                    e.key === "Home" ? "math" : e.key === "End" ? "ela" : ela ? "math" : "ela";
                  setSubject(next);
                  (next === "math" ? mathRef : elaRef).current?.focus();
                }
              }}
            >
              <Button
                ref={mathRef}
                id="math-tab"
                role="tab"
                aria-selected={!ela}
                aria-controls="example-panel"
                tabIndex={ela ? -1 : 0}
                onClick={() => setSubject("math")}
              >
                <Calculator size={14} /> Math
              </Button>
              <Button
                ref={elaRef}
                id="ela-tab"
                role="tab"
                aria-selected={ela}
                aria-controls="example-panel"
                tabIndex={ela ? 0 : -1}
                onClick={() => setSubject("ela")}
              >
                <BookOpen size={14} /> English Language Arts
              </Button>
            </div>
          </div>
          <div
            className="workbench"
            id="example-panel"
            role="tabpanel"
            aria-labelledby={ela ? "ela-tab" : "math-tab"}
            key={subject}
            tabIndex={0}
          >
            <div className="workbench-top">
              <div>
                <p className="eyebrow mb-1">
                  {ela ? "Grade 10 · Literary interpretation" : "Grade 7 · Two-step equations"}
                </p>
                <h3>
                  {ela
                    ? "How does Mara’s decision reveal her attitude toward change?"
                    : "Solve 2x + 3 = 11"}
                </h3>
              </div>
              <Tag tone="blue">{ela ? "Sample analysis" : "Student work"}</Tag>
            </div>
            {ela && (
              <div className="px-6 py-3 text-xs leading-6 border-b border-border text-muted-foreground">
                “Mara paused at the gate. The key felt unfamiliar in her hand. She took a breath and
                stepped onto the road, leaving the gate open.”
              </div>
            )}
            <div className="example-grid">
              <div className="student-paper">
                <div className="student-label">
                  <span className="student-avatar">A</span> Student A{" "}
                  <span className="ml-auto text-muted-foreground font-normal text-[10px]">
                    Fictional response
                  </span>
                </div>
                {ela ? (
                  <div className="text-sm leading-7 my-5 min-h-[117px]">
                    “Mara is ready for change because she decides to leave her old life behind.”
                  </div>
                ) : (
                  <div className="handwriting">
                    <div>2x + 3 = 11</div>
                    <div className="marked">
                      2x = 14 <span className="text-base ml-4">← check this step</span>
                    </div>
                    <div>x = 7</div>
                  </div>
                )}
                <div className="feedback-note">
                  <strong>Response-specific feedback</strong>
                  {ela
                    ? "You have a clear claim. Add a quotation from the passage and explain how it supports your interpretation."
                    : "To undo + 3, subtract 3 from both sides. That gives 2x = 8. Your division step was right."}
                </div>
              </div>
              <div className="student-paper">
                <div className="student-label">
                  <span className="student-avatar bg-secondary">B</span> Student B{" "}
                  <span className="ml-auto text-muted-foreground font-normal text-[10px]">
                    Fictional response
                  </span>
                </div>
                {ela ? (
                  <div className="text-sm leading-7 my-5 min-h-[117px]">
                    “Mara is ready for change. The text says, ‘she took a breath and stepped onto
                    the road, leaving the gate open.’”
                  </div>
                ) : (
                  <div className="handwriting">
                    <div>2x + 3 = 11</div>
                    <div className="marked">2x = 14</div>
                    <div className="marked">
                      x = 14 <span className="text-base ml-4">← one more step</span>
                    </div>
                  </div>
                )}
                <div className="feedback-note">
                  <strong>Response-specific feedback</strong>
                  {ela
                    ? "Your quotation gives evidence. Explain how “leaving the gate open” connects to your claim about change."
                    : "First subtract 3 on both sides. Then divide both sides by 2 to isolate x. Two steps, one at a time."}
                </div>
              </div>
            </div>
            <div className="reteach-strip">
              <div className="flex items-center gap-3">
                <Users size={22} />
                <div>
                  <span className="eyebrow">One shared reteach</span>
                  <strong>
                    {ela
                      ? "Connect the claim, evidence, and reasoning"
                      : "Use inverse operations to isolate the variable"}
                  </strong>
                </div>
              </div>
              <span className="tag tag-sage">
                <Check size={12} /> Teacher has the final say
              </span>
            </div>
          </div>
          <div className="mt-4 flex justify-center text-[11px] text-muted-foreground items-center gap-2">
            <LockKeyhole size={12} /> Feedback stays private until you approve and share it.
          </div>
        </section>
        <section className="flow-section">
          <div className="page-width">
            <div className="flow-header">
              <div>
                <p className="eyebrow mb-2">From student work to next steps</p>
                <h2>Less guesswork. More focused teaching.</h2>
              </div>
              <Link to="/how-it-works" className="text-sm flex gap-2 items-center">
                How it works <ArrowRight size={16} />
              </Link>
            </div>
            <div className="flow-grid">
              {[
                {
                  n: "01",
                  title: "Start with student work",
                  text: "Bring in math steps or written responses. Keep the subject, grade, and learning goal together.",
                },
                {
                  n: "02",
                  title: "Look beyond the answer",
                  text: "Review evidence-backed patterns and individual gaps. Different mistakes deserve different feedback.",
                },
                {
                  n: "03",
                  title: "Choose the next step",
                  text: "Edit draft feedback, approve what fits, and plan a focused reteach for your students.",
                },
              ].map((item) => (
                <div className="flow-item" key={item.n}>
                  <span>{item.n} /</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight className="-rotate-45" />;
}
