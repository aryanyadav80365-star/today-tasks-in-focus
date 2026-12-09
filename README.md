# AI Task Management Assistant

Organize tasks with due dates and break large assignments into small, reviewable next steps.
Built for students managing assignments and small project teams.

## Pages

| Page | Path | What it does |
| --- | --- | --- |
| Task Board | `/` | Tasks by status; search, filter by priority or owner; drag a card or use its menu to move it |
| New Task | `/tasks/new` | Validated form (a blank title is rejected), live preview, step planner |
| Task Details | `/tasks/:id` | Edit, delete, change status/priority/due date/owner, manage steps |
| Today Focus | `/today` | Today's deadlines, overdue work, the next small step per task, week-ahead chart |

## Setup

```sh
bun install
bun run dev      # http://localhost:8080
bunx vitest run  # the six task-rule tests in src/test/tasks.test.ts
```

## Data and seed

This version is frontend only: there is no backend, database or sign-in.

- Records follow the brief: `tasks(id, owner_id, title, description, due_at, priority, status)` and
  `subtasks(id, task_id, title, completed, sequence)` — see `src/lib/tasks/types.ts`.
- Sample data is created by `makeSeed()` in `src/lib/tasks/seed.ts`, with deadlines placed relative to the current day.
- Changes are saved in the browser's local storage under `ai-task-assistant:v1`. "Restore sample data" in the
  sidebar re-seeds; clearing site data does the same.
- Permissions: none are enforced yet. Everyone using the browser sees every task. `owner_id` is stored on each
  task so that per-owner access rules can be added when a backend is connected.

## AI-assisted feature

The step suggester is a **labelled mock**. `src/lib/tasks/ai-breakdown.ts` picks a plan from built-in templates
using keywords in the task; no API or model is called. Suggested steps are always reviewed (edit, untick, remove)
before they are added.

## Structure

- `src/lib/tasks/` — types, validation, pure reducer, store (`useTasks()`), seed, mock AI
- `src/components/tasks/` — reusable UI: cards, form, date picker, step list, AI panel, app shell
- `src/routes/` — the four pages
