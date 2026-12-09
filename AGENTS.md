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

- Task data lives in `src/lib/tasks/`; components read and write only through `useTasks()` (`store.tsx`). Why: pages stay unaware of how data is saved.
- Every read and write goes through a server function in `tasks.functions.ts` with `requireSupabaseAuth` and a zod schema from `validation.ts`; never query tables from components. Why: inputs are validated on the server and RLS runs as the signed-in user.
- The store applies each change with the pure `reducer.ts` first, then saves in a serial queue and reloads on failure. Why: instant UI, saves arrive in order, and failures self-correct.
- `owner_id` is always the signed-in user, set on the server; `MEMBERS` holds only that user (`setSignedInMember`). Why: RLS limits each person to their own tasks.
- Record shapes match the project brief exactly (`tasks`, `subtasks` field names, snake_case). Why: the brief is the spec.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate in `route.tsx`); `/` only redirects to `/board`; `/auth` and `/reset-password` are public. Why: the session lives in the browser.
- AI breakdown: `suggestSteps` calls `ai-breakdown.server.ts` and falls back to the templates in `ai-breakdown.ts` with `source: "mock"`; the UI must label mock results. Why: works without an AI key, and never misleads.
- Schema changes go through the migration tool only; sample data is loaded per user by `loadSampleData`, on request. Why: rows need an owner, so they cannot be seeded in a migration.
- Reusable task UI lives in `src/components/tasks/`; pages compose it. Colours come from tokens in `src/styles.css` (ink, lime, urgent/high/medium/low).
- Task rules are tested in `src/test/tasks.test.ts`; run `bunx vitest run`.
