import { PublicShell, PageHeading, DemoLinks } from "./primitives";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
export function PublicPage({ kind }: { kind: string }) {
  const title =
    kind === "how-it-works"
      ? "From student work to a focused reteach"
      : kind === "for-teachers"
        ? "Your judgment. A clearer picture."
        : kind === "for-students"
          ? "Your next step starts here."
          : kind === "privacy"
            ? "Privacy"
            : "Terms of use";
  return (
    <PublicShell>
      <main className="page-width legal">
        <PageHeading eyebrow="MisconceptionIQ" title={title} />
        {kind === "how-it-works" ? (
          <>
            <h2>01 · Create an assignment</h2>
            <p>
              Choose Math or English Language Arts, a grade from 6–12, and a skill. Add questions or
              a reading prompt, an optional passage, and rubric criteria.
            </p>
            <h2>02 · Review the work</h2>
            <p>
              Equation checks compare answers and shown steps. Final-only or unsupported math
              responses need teacher review. The ELA demo shows sample patterns; other ELA responses
              are reviewed by the teacher against the rubric.
            </p>
            <h2>03 · Approve the next step</h2>
            <p>
              Confirm suggested patterns, edit response-specific feedback, and approve it before
              sharing. Assign a focused mini-lesson when it fits.
            </p>
            <div className="mt-8">
              <DemoLinks />
            </div>
          </>
        ) : kind === "for-teachers" ? (
          <>
            <p>Grades 6–12 · Math & English Language Arts</p>
            <h2>Keep the evidence in view</h2>
            <p>
              Review submitted work, distinguish a shared pattern from an individual gap, and choose
              feedback that fits each response. Your review comes before approval and sharing.
            </p>
            <h2>One workflow, subject-specific criteria</h2>
            <p>
              Use inverse-operation checks for supported two-step equations. In English Language
              Arts, provide your passage and criteria for claim, textual evidence, and reasoning.
              Multiple literary interpretations may be valid.
            </p>
            <DemoLinks />
          </>
        ) : kind === "for-students" ? (
          <>
            <p>
              Join your teacher’s class using the class code. Open a published assignment, save your
              work, and submit when you’re ready.
            </p>
            <h2>Feedback from your teacher</h2>
            <p>
              You will see feedback only after your teacher has reviewed, approved, and shared it.
              Assigned mini-lessons and your submitted work stay together in your student workspace.
            </p>
            <Button asChild className="mt-6">
              <Link to="/student">Join an assignment</Link>
            </Button>
          </>
        ) : kind === "privacy" ? (
          <>
            <p>
              MisconceptionIQ keeps classroom responses private to enrolled students and the teacher
              who owns the assignment. Draft analysis and feedback are not visible to students.
              Feedback becomes visible only after approval and sharing.
            </p>
            <h2>Fictional demos</h2>
            <p>
              Public demos use fictional student names and responses. Demo edits do not change
              classroom records.
            </p>
            <h2>Optional AI</h2>
            <p>
              Supported math checks run without an external AI service. If the app owner configures
              the optional Anthropic integration, written responses may be processed by that
              provider for suggested feedback. Teachers should not place identifying or sensitive
              information in response text.
            </p>
            <h2>Institutional use</h2>
            <p>
              Schools must review their own privacy, retention, consent, and data-processing
              requirements before using real student information. This page is not a claim of
              regulatory certification.
            </p>
          </>
        ) : (
          <>
            <p>
              MisconceptionIQ supports teacher review of student work; its suggestions do not
              replace professional judgment or constitute a definitive diagnosis of student
              understanding.
            </p>
            <h2>Scope of analysis</h2>
            <p>
              Math verification supports a limited set of one-variable two-step equations. ELA
              automated analysis is limited to fictional sample responses. Teachers remain
              responsible for reviewing, editing, approving, and sharing feedback.
            </p>
            <h2>Account responsibility</h2>
            <p>
              Use only classroom data you are authorized to manage. Keep account access secure and
              comply with your school’s policies.
            </p>
          </>
        )}
      </main>
    </PublicShell>
  );
}
