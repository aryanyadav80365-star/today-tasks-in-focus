import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { MemberAvatar, PageHeader, ProgressBar } from "@/components/tasks/bits";
import { TaskCard } from "@/components/tasks/TaskCard";
import { MEMBERS, PRIORITIES, STATUSES, isPriority, statusMeta } from "@/lib/tasks/constants";
import { byUrgency, isOverdue, progressOf } from "@/lib/tasks/format";
import { useTasks } from "@/lib/tasks/store";
import type { Status } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: z.string().optional(),
  priority: z.string().optional(),
  owner: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/board")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Task Board — AI Task Management Assistant" },
      { name: "description", content: "See every task by status, filter by priority or owner, and move work forward." },
      { property: "og:title", content: "Task Board — AI Task Management Assistant" },
      { property: "og:description", content: "See every task by status, filter by priority or owner, and move work forward." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TaskBoard,
});

const chip =
  "focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-input bg-card text-foreground/75 hover:border-primary/40 hover:bg-accent/60";

function TaskBoard() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { tasks, subtasks, subtasksFor, updateTask, deleteTask, restoreTask } = useTasks();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<Status | null>(null);
  const now = new Date();

  const q = (search.q ?? "").trim().toLowerCase();
  const priority = isPriority(search.priority) ? search.priority : undefined;
  const owner = MEMBERS.some((m) => m.id === search.owner) ? search.owner : undefined;
  const filtering = q.length > 0 || priority !== undefined || owner !== undefined;

  const setSearch = (patch: Partial<z.infer<typeof searchSchema>>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const visible = useMemo(
    () =>
      tasks
        .filter((t) => (priority ? t.priority === priority : true))
        .filter((t) => (owner ? t.owner_id === owner : true))
        .filter((t) => (q ? `${t.title} ${t.description}`.toLowerCase().includes(q) : true))
        .sort(byUrgency),
    [tasks, priority, owner, q],
  );

  const open = tasks.filter((t) => t.status !== "done");
  const weekAhead = now.getTime() + 7 * 24 * 60 * 60 * 1000;
  const dueThisWeek = open.filter((t) => t.due_at && new Date(t.due_at).getTime() >= now.getTime() && new Date(t.due_at).getTime() <= weekAhead);
  const overdue = open.filter((t) => isOverdue(t, now));
  const steps = progressOf(subtasks);

  const move = (id: string, status: Status) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || task.status === status) return;
    updateTask(id, { status });
    toast.success(`Moved to ${statusMeta(status).label}`, { description: task.title });
  };

  const remove = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const steps = subtasksFor(id);
    deleteTask(id);
    toast("Task deleted", {
      description: task.title,
      action: { label: "Undo", onClick: () => restoreTask(task, steps) },
    });
  };

  const stats = [
    { label: "Open tasks", value: open.length, note: `${tasks.length - open.length} done` },
    { label: "Due in 7 days", value: dueThisWeek.length, note: "upcoming deadlines" },
    { label: "Overdue", value: overdue.length, note: overdue.length === 0 ? "nothing late" : "needs attention", alert: overdue.length > 0 },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={format(now, "EEEE, d MMMM")}
        title="Task Board"
        lead="Everything on the team's plate, by status. Drag a card to move it, or use its menu."
        actions={
          <Link
            to="/tasks/new"
            className="focus-ring inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-card transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" aria-hidden /> New task
          </Link>
        }
      />

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className="surface animate-rise p-4" style={{ animationDelay: `${i * 60}ms` }}>
            <p className="eyebrow">{s.label}</p>
            <p className={cn("mt-2 font-display text-4xl leading-none", s.alert && "text-urgent")}>{s.value}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{s.note}</p>
          </div>
        ))}
        <div className="animate-rise rounded-2xl bg-ink p-4 text-ink-foreground shadow-card" style={{ animationDelay: "180ms" }}>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">Steps completed</p>
          <p className="mt-2 font-display text-4xl leading-none">
            {steps.done}
            <span className="text-xl text-ink-muted"> / {steps.total}</span>
          </p>
          <ProgressBar pct={steps.pct} label={`${steps.pct}% of all steps completed`} tone="bg-lime" className="mt-3 bg-ink-foreground/15" />
        </div>
      </section>

      <section aria-label="Filters" className="surface flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={search.q ?? ""}
            onChange={(e) => setSearch({ q: e.target.value || undefined })}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="focus-ring h-9 w-full rounded-lg border border-input bg-background/60 pl-9 pr-3 text-sm placeholder:text-muted-foreground/70"
          />
        </div>
        <div role="group" aria-label="Filter by priority" className="flex flex-wrap items-center gap-1.5">
          <button type="button" aria-pressed={!priority} onClick={() => setSearch({ priority: undefined })} className={cn(chip, !priority ? chipOn : chipOff)}>
            All priorities
          </button>
          {PRIORITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={priority === p.id}
              onClick={() => setSearch({ priority: priority === p.id ? undefined : p.id })}
              className={cn(chip, priority === p.id ? chipOn : chipOff)}
            >
              <span className={cn("size-1.5 rounded-full", priority === p.id ? "bg-lime" : p.dot)} aria-hidden />
              {p.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Filter by owner" className="flex items-center gap-1.5 lg:ml-auto">
          {MEMBERS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={owner === m.id}
              aria-label={`Show ${m.name}'s tasks`}
              onClick={() => setSearch({ owner: owner === m.id ? undefined : m.id })}
              className={cn(
                "focus-ring rounded-full p-0.5 transition-all",
                owner === m.id ? "ring-2 ring-primary" : owner ? "opacity-45 hover:opacity-100" : "hover:ring-2 hover:ring-primary/30",
              )}
            >
              <MemberAvatar ownerId={m.id} />
            </button>
          ))}
          {filtering ? (
            <button
              type="button"
              onClick={() => setSearch({ q: undefined, priority: undefined, owner: undefined })}
              className="focus-ring ml-1 inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden /> Clear
            </button>
          ) : null}
        </div>
      </section>

      <p className="sr-only" role="status">
        Showing {visible.length} of {tasks.length} tasks
      </p>

      <section
        aria-label="Board"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 xl:mx-0 xl:grid xl:grid-cols-4 xl:overflow-visible xl:px-0"
      >
        {STATUSES.map((column) => {
          const cards = visible.filter((t) => t.status === column.id);
          const isOver = overColumn === column.id && draggingId !== null;
          return (
            <div
              key={column.id}
              role="group"
              aria-label={`${column.label}, ${cards.length} ${cards.length === 1 ? "task" : "tasks"}`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (overColumn !== column.id) setOverColumn(column.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverColumn(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || draggingId;
                if (id) move(id, column.id);
                setOverColumn(null);
                setDraggingId(null);
              }}
              className={cn(
                "flex w-[84vw] max-w-[340px] shrink-0 snap-center flex-col rounded-3xl border border-transparent bg-secondary/60 p-2.5 transition-colors xl:w-auto xl:max-w-none",
                isOver && "border-primary/40 bg-lime/25",
              )}
            >
              <div className="flex items-center gap-2 px-2 pb-2.5 pt-1.5">
                <span className={cn("size-2 rounded-full", column.dot)} aria-hidden />
                <h2 className="text-sm font-semibold">{column.label}</h2>
                <span className="rounded-full bg-card px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{cards.length}</span>
                <Link
                  to="/tasks/new"
                  search={{ status: column.id }}
                  aria-label={`New task in ${column.label}`}
                  className="focus-ring ml-auto inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                >
                  <Plus className="size-4" aria-hidden />
                </Link>
              </div>
              <div className="flex min-h-28 flex-1 flex-col gap-2.5">
                {cards.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    subtasks={subtasksFor(task.id)}
                    now={now}
                    draggable
                    dragging={draggingId === task.id}
                    onDragStart={() => setDraggingId(task.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOverColumn(null);
                    }}
                    onMove={(status) => move(task.id, status)}
                    onDelete={() => remove(task.id)}
                  />
                ))}
                {cards.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-input p-4 text-center text-xs text-muted-foreground">
                    {filtering ? "No matching tasks here" : `Nothing ${column.label.toLowerCase()} — drop a task here`}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
