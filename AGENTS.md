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

## Project rules

- Task data lives in `src/lib/tasks/` (types, pure `reducer.ts`, `store.tsx` context, `seed.ts`, `validation.ts`); components read and write only through `useTasks()`. Why: a backend can replace the store later without touching pages.
- Record shapes match the project brief exactly (`tasks`, `subtasks` field names, snake_case). Why: the brief is the spec and the future table schema.
- The store loads from browser storage in an effect, and `AppShell` renders pages only once it is ready. Why: dates and storage differ between server and browser render.
- The step suggester (`ai-breakdown.ts`) is a labelled mock with no network call. Why: the user asked for frontend only; keep its `Breakdown` shape if a real model replaces it.
- Reusable task UI lives in `src/components/tasks/`; pages in `src/routes/` compose it. Colours come from tokens in `src/styles.css` (ink, lime, urgent/high/medium/low).
- Task rules are tested in `src/test/tasks.test.ts`; run `bunx vitest run`.
