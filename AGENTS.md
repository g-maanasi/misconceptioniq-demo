<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Preserve the source classroom/assessment/submission entities and positional question IDs; freeze published content so existing answers cannot be reinterpreted.
- Keep private reads and writes behind Cloud RLS and authenticated server functions; use a separate protected role table and one-time verified onboarding.
- Keep public fictional demos separate from application records and use the same review view; demo edits are ephemeral and cannot release real feedback.
- Preserve deterministic equation checks and optional Anthropic rewording; ELA automation is sample-only so arbitrary literary interpretations remain teacher-reviewed.
- Define shared page metadata and semantic design tokens centrally while giving each content route a distinct title and description.
- Store corrected image work separately from immutable submissions and save teacher-reviewed grades through the existing cluster/feedback approval boundary, so original answers remain intact.
- Use managed vision only for verbatim transcription; ELA grading remains teacher-authored against the prompt and rubric.
- Search generic allowlisted misconception topics through Firecrawl and verify YouTube oEmbed metadata before saving videos, so student data never enters video searches and invented links cannot be added.
