# MisconceptionIQ update and verification

## Ready
- Public pages now cover grades 6–12 Math and English Language Arts, retain “Small mistakes. Meaningful insights.”, and use the supplied supporting copy.
- Keyboard-accessible Math/ELA homepage example, response-specific feedback, and shared reteach.
- Required subject and grade for new assignments; optional ELA passage, rubric criteria, and private model answer.
- Original classroom, assessment, question, draft, submission, analysis, feedback, lesson, and progress entities retained in Lovable Cloud. Roles are protected separately from profiles.
- Published questions are immutable; legacy missing grades remain unspecified until set by the teacher.
- Original supported equation checks remain. Suggested causes require a supporting shown step; final-only answers are marked for review.
- Grade 7 Math and Grade 10 ELA fictional demos use the same teacher review view. Demo edits are ephemeral and cannot send real feedback.
- The source private retention operation is preserved and also clears derived evidence. Automatic scheduling remains inactive.
- Original mini-lesson IDs (`inverse-ops`, `isolate-steps`) and guided/independent practice content are retained.
- Optional Anthropic integration is preserved, with evidence validation and deterministic fallback. It is not used by the ELA sample.

## Verification performed
- Harness build/type checks: latest result **build OK**.
- **41 passing tests**: equation behavior, supported grades, required subject/grade, ELA sample boundaries, AI validation/fallback, CSV parsing, Cloud-schema/RLS behavior, immutable submissions, question secrecy, evidence links, and approval records.
- Browser: both demos from responses → analysis → confirmation → feedback approval → sharing → assigned reteach.
- Browser: homepage keyboard switcher and mobile navigation at 320px and 390px; no horizontal overflow. Desktop checked at 1280px.
- Signed-in Cloud checks used **temporary test accounts**, not the owner's account: verified onboarding, classroom creation, Math and ELA assignment creation/readback, publishing, two student joins, draft saves, one-time submissions, analysis persistence, and student lesson completion.
- Actual student views confirmed draft feedback is private, approved-but-unshared feedback is private, shared feedback reaches only its intended student, and withdrawal removes visibility.
- A saved verification Math assignment with its grade temporarily cleared opened with its original question and responses; the teacher could restore the grade. This is a compatibility fixture, not an imported production assignment.
- Temporary verification records were removed after checking.

## Files changed
- `src/routes/`: public, account, teacher, student, and demo pages with page-specific titles/descriptions.
- `src/components/miq/`: shared public/portal layouts, subject examples, assignment builder/review, feedback editor, student pages, original lesson player, and sign-in controls.
- `src/lib/engine/`: preserved equation checker and evidence-aware grouping.
- `src/lib/ai/`: optional server-only Anthropic integration and validation tests.
- `src/lib/miq.ts`, `app.functions.ts`, `queries.ts`, `csv.ts`: subject/grade contracts, Cloud actions, queries, and CSV import.
- `src/styles.css`: source-inspired navy/sage/off-white semantic theme and mobile layouts.
- `drizzle/migrations/`: application schema, grants/RLS, fictional demos, atomic analysis, lesson content, evidence guards, and approval history.
- `src/test/database.test.ts`, engine/AI/CSV tests: focused behavioral checks.
- `AGENTS.md`, `roadmap.md`, and migration ledger: architecture and remaining work.
- Generated Cloud types and social-login integration were updated by Lovable tools.

## Still needed / limitations
1. **Existing records and accounts were not in the ZIP.** The preview does not contain original assignments, submissions, or users. Attach per-table CSV/JSON exports plus users with original IDs and email addresses. Do not include passwords or tokens. User mapping/import and first-login verification/password setup remain pending; the protected identity-mapping table is prepared but has no imported identities. Old passwords and sessions do not carry over.
2. **ELA is sample-only.** “Sample analysis” applies only to the two specified fictional responses. Other ELA work is rubric-based teacher review; no general-purpose literary interpretation scoring is claimed.
3. **Math is deliberately narrow:** supported one-variable `ax ± b = c` equations, numeric answers, and multiple choice. Unsupported formats and ambiguous evidence require teacher review.
4. Optional live Anthropic verification needs its existing API key and model configuration through a secure secret form. Mocked provider behavior passed; no live provider call was made.
5. Real email verification, password-reset delivery, Google/Lovable external sign-in, and imported-user access were not exercised. Email/password and social providers are enabled, but these live paths need user interaction and the missing exports.
6. Source deployment documents list retention scheduling, SMTP/custom sender, monitoring, backups, and institutional privacy review as manual, unverified operations. These are not claimed as active. No deployed webhook, payment, storage, or LMS integration was detected.
7. The source Next.js app supports **CSV import**, not a complete records export interface. The separate legacy HTML report export is not a database migration export and is not represented as a production Next.js feature.
8. Lists are bounded; large-school pagination/analytics is not implemented. Completion counts are activity, not measured mastery.

## Next: add your existing data
The preview does not include your original records. From the original database service, export application tables as CSV or JSON and export users with email addresses and original user IDs; attach those files here. Existing profiles and ownership can then be mapped to verified Cloud accounts. Users will verify their email and choose a new password on first access.

Or reply “Skip for now.”

Migration approach: **migrate-external-project**. The application update is ready for review; migration is not complete while original records, users, and live integrations remain unverified.
