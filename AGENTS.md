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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- App data (tasks, plans, research, chat, settings) lives only in localStorage through `src/lib/store.ts`; no database or accounts. Why: the owner asked for browser-only persistence.
- All AI calls go through the single streaming route `src/routes/api/ai.ts` → `src/lib/ai.server.ts` (prompts live there) and are consumed with `useAiStream` from `src/lib/ai-client.ts`. Why: real AI needs a server-held key; one path keeps it light.
- Never show simulated or canned text as AI output; on failure show the error instead. Why: explicit owner requirement.
- AI output is markdown, shown with `AiOutput` (copy + edit). Why: every AI result must be editable and copyable.
- Single dark theme (charcoal + red) defined in `src/styles.css`; `<html>` always carries `dark`.
