import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { addDays, differenceInCalendarDays, format } from "date-fns";
import { ArrowRight, CalendarPlus, Check, PartyPopper, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DueChip, MemberAvatar, PriorityBadge, ProgressBar, ProgressRing } from "@/components/tasks/bits";
import { Checkbox } from "@/components/ui/checkbox";
import { CURRENT_USER_ID, PRIORITIES, memberById } from "@/lib/tasks/constants";
import { byUrgency, isDueToday, isOverdue, progressOf } from "@/lib/tasks/format";
import { useTasks } from "@/lib/tasks/store";
import type { Task } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/today")({
  head: () => ({
    meta: [
      { title: "Today Focus — AI Task Management Assistant" },
      { name: "description", content: "Today's deadlines, overdue work and the next small step for each task." },
      { property: "og:title", content: "Today Focus — AI Task Management Assistant" },
      { property: "og:description", content: "Today's deadlines, overdue work and the next small step for each task." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TodayFocus,
});

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function TodayFocus() {
  const { tasks, subtasksFor, toggleSubtask, updateTask } = useTasks();
  const [scope, setScope] = useState<"mine" | "team">("mine");
  const now = new Date();
  const me = memberById(CURRENT_USER_ID);
  const firstName = me?.name.split(" ")[0] ?? "there";

  const scoped = tasks.filter((t) => (scope === "mine" ? t.owner_id === CURRENT_USER_ID : true));
  const open = scoped.filter((t) => t.status !== "done").sort(byUrgency);
  const overdue = open.filter((t) => isOverdue(t, now));
  const dueToday = scoped.filter((t) => isDueToday(t, now) && !isOverdue(t, now)).sort(byUrgency);
  const plate = [...overdue, ...dueToday];
  const plateDone = plate.filter((t) => t.status === "done").length;
  const plateLeft = plate.length - plateDone;
  const platePct = plate.length === 0 ? 100 : Math.round((plateDone / plate.length) * 100);
  const stepsLeftToday = plate
    .filter((t) => t.status !== "done")
    .reduce((sum, t) => sum + subtasksFor(t.id).filter((s) => !s.completed).length, 0);

  // The next small step for each open task, most urgent task first.
  const nextSteps = open
    .map((task) => ({ task, step: subtasksFor(task.id).find((s) => !s.completed), progress: progressOf(subtasksFor(task.id)) }))
    .slice(0, 6);

  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(now, i);
    const count = open.filter((t) => t.due_at && differenceInCalendarDays(new Date(t.due_at), now) === i).length;
    return { day, count };
  });
  const weekMax = Math.max(1, ...week.map((d) => d.count));
  const weekTotal = week.reduce((sum, d) => sum + d.count, 0);

  const upcoming = open.filter((t) => {
    if (!t.due_at) return false;
    const days = differenceInCalendarDays(new Date(t.due_at), now);
    return days >= 1 && days <= 7;
  });

  const mix = PRIORITIES.map((p) => ({ ...p, count: open.filter((t) => t.priority === p.id).length }));

  const finish = (task: Task) => {
    updateTask(task.id, { status: "done" });
    toast.success("Marked as done", {
      description: task.title,
      action: { label: "Undo", onClick: () => updateTask(task.id, { status: task.status }) },
    });
  };

  const moveToToday = (task: Task) => {
    const due = new Date();
    due.setHours(23, 0, 0, 0);
    updateTask(task.id, { due_at: due.toISOString() });
    toast.success("Rescheduled to tonight, 11:00 PM", { description: task.title });
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Today Focus · {format(now, "EEEE, d MMMM")}</p>
          <h1 className="mt-2 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
            {greeting(now.getHours())}, {firstName}.
          </h1>
        </div>
        <div role="group" aria-label="Whose tasks to show" className="inline-flex shrink-0 self-start rounded-xl border bg-card p-1 shadow-xs sm:self-auto">
          {(["mine", "team"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={scope === s}
              onClick={() => setScope(s)}
              className={cn(
                "focus-ring h-8 rounded-lg px-3.5 text-sm font-medium transition-colors",
                scope === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "mine" ? "My tasks" : "Whole team"}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-label="Today's progress" className="relative animate-rise overflow-hidden rounded-3xl bg-ink p-6 text-ink-foreground shadow-lift sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-lime/20 blur-3xl" aria-hidden />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <ProgressRing
              pct={platePct}
              size={148}
              stroke={12}
              label={`${plateDone} of ${plate.length} tasks for today finished`}
              trackClass="stroke-ink-foreground/12"
              barClass="stroke-lime"
            >
              <span className="font-display text-4xl leading-none">{platePct}%</span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-muted">of today</span>
            </ProgressRing>
            <div className="min-w-0">
              <h2 className="font-display text-3xl leading-tight sm:text-4xl">
                {plate.length === 0
                  ? "Nothing is due today."
                  : plateLeft === 0
                    ? "Today is cleared."
                    : `${plateLeft} ${plateLeft === 1 ? "task needs" : "tasks need"} you today.`}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                {plateLeft === 0
                  ? "Use the time to get ahead on something due later this week."
                  : `${stepsLeftToday} small ${stepsLeftToday === 1 ? "step" : "steps"} left across them${overdue.length > 0 ? `, and ${overdue.length} already overdue` : ""}. Start with the first one below.`}
              </p>
              <dl className="mt-5 grid max-w-sm grid-cols-3 gap-3">
                {[
                  { k: "Due today", v: dueToday.length },
                  { k: "Overdue", v: overdue.length },
                  { k: "Finished", v: plateDone },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl border border-ink-foreground/10 px-3 py-2.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">{s.k}</dt>
                    <dd className="mt-1 font-display text-2xl leading-none">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section aria-labelledby="week-heading" className="surface animate-rise p-6 [animation-delay:80ms]">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="week-heading" className="font-display text-2xl leading-none">The week ahead</h2>
            <span className="font-mono text-[11px] text-muted-foreground">{weekTotal} due</span>
          </div>
          <div
            className="mt-5 grid h-36 grid-cols-7 items-end gap-2"
            role="img"
            aria-label={`Open tasks due per day: ${week.map((d) => `${format(d.day, "EEEE")} ${d.count}`).join(", ")}`}
          >
            {week.map((d, i) => (
              <div key={i} className="flex h-full flex-col items-center justify-end gap-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">{d.count > 0 ? d.count : ""}</span>
                <div
                  className={cn(
                    "w-full rounded-lg transition-[height] duration-700 ease-out",
                    d.count === 0 ? "bg-muted" : i === 0 ? "bg-lime" : "bg-primary/85",
                  )}
                  style={{ height: d.count === 0 ? 6 : `${Math.max(16, (d.count / weekMax) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-2 text-center" aria-hidden>
            {week.map((d, i) => (
              <span key={i} className={cn("text-[11px]", i === 0 ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {i === 0 ? "Today" : format(d.day, "EEE")}
              </span>
            ))}
          </div>

          <div className="mt-6 border-t pt-4">
            <p className="eyebrow">Open tasks by priority</p>
            <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              {mix.map((p) =>
                p.count > 0 ? <div key={p.id} className={cn("h-full transition-all duration-500", p.bar)} style={{ flexGrow: p.count }} /> : null,
              )}
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {mix.map((p) => (
                <li key={p.id} className="inline-flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", p.dot)} aria-hidden /> {p.label}
                  <span className="font-mono text-foreground">{p.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-labelledby="next-heading" className="surface p-5 sm:p-6">
          <h2 id="next-heading" className="font-display text-3xl leading-none">Next small steps</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">One step per task, most urgent first. Tick it off and the next one appears.</p>

          {nextSteps.length === 0 ? (
            <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed p-8 text-center">
              <PartyPopper className="size-7 text-primary" aria-hidden />
              <p className="mt-3 font-display text-2xl">All clear</p>
              <p className="mt-1 text-sm text-muted-foreground">No open tasks here. Add one when something comes up.</p>
              <Link to="/tasks/new" className="focus-ring mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
                <Plus className="size-4" aria-hidden /> New task
              </Link>
            </div>
          ) : (
            <ol className="mt-5 space-y-2.5">
              {nextSteps.map(({ task, step, progress }, i) => (
                <li
                  key={task.id}
                  className={cn(
                    "animate-rise rounded-2xl border p-4 transition-colors hover:border-primary/25",
                    i === 0 ? "border-primary/25 bg-lime/20" : "bg-card",
                  )}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
                    {step ? (
                      <Checkbox
                        checked={false}
                        onCheckedChange={() => {
                          toggleSubtask(step.id);
                          toast.success("Step done", { description: step.title });
                        }}
                        aria-label={`Mark done: ${step.title}`}
                        className="mt-0.5 size-5 rounded-full"
                      />
                    ) : (
                      <span className="mt-0.5 inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Sparkles className="size-3" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0">
                      {i === 0 ? <p className="eyebrow mb-1 text-lime-foreground/80">Start here</p> : null}
                      <p className="text-[15px] font-medium leading-snug">
                        {step ? step.title : progress.total > 0 ? "All steps done — mark the task finished" : "Break this task into steps"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <Link
                          to="/tasks/$taskId"
                          params={{ taskId: task.id }}
                          className="focus-ring inline-flex min-w-0 max-w-full items-center gap-1 rounded-sm text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                          <span className="truncate">{task.title}</span>
                          <ArrowRight className="size-3 shrink-0" aria-hidden />
                        </Link>
                        <DueChip dueAt={task.due_at} now={now} />
                        {progress.total > 0 ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {progress.done}/{progress.total}
                          </span>
                        ) : null}
                        {scope === "team" ? <MemberAvatar ownerId={task.owner_id} size="sm" /> : null}
                      </div>
                      {progress.total > 0 ? (
                        <ProgressBar pct={progress.pct} label={`${progress.done} of ${progress.total} steps done`} className="mt-3 h-1 bg-foreground/8" />
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-5">
          <section aria-labelledby="deadlines-heading" className="surface p-5 sm:p-6">
            <h2 id="deadlines-heading" className="font-display text-2xl leading-none">Today's deadlines</h2>
            {plate.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing due today and nothing overdue.</p>
            ) : (
              <ul className="mt-4 divide-y">
                {plate.map((task) => {
                  const done = task.status === "done";
                  const late = isOverdue(task, now);
                  return (
                    <li key={task.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          to="/tasks/$taskId"
                          params={{ taskId: task.id }}
                          className={cn(
                            "focus-ring block truncate rounded-sm text-sm font-medium underline-offset-4 hover:underline",
                            done && "text-muted-foreground line-through decoration-muted-foreground/40",
                          )}
                        >
                          {task.title}
                        </Link>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <DueChip dueAt={task.due_at} now={now} done={done} />
                          <PriorityBadge priority={task.priority} />
                        </div>
                      </div>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                          <Check className="size-4" aria-hidden /> Done
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {late ? (
                            <button
                              type="button"
                              onClick={() => moveToToday(task)}
                              aria-label={`Reschedule ${task.title} to tonight`}
                              title="Reschedule to tonight"
                              className="focus-ring inline-flex size-8 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                              <CalendarPlus className="size-4" aria-hidden />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => finish(task)}
                            aria-label={`Mark ${task.title} as done`}
                            className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border bg-card px-2.5 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
                          >
                            <Check className="size-3.5" aria-hidden /> Done
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="upcoming-heading" className="surface p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="upcoming-heading" className="font-display text-2xl leading-none">Coming up</h2>
              <Link to="/board" className="focus-ring rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Open board
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing else due in the next seven days.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {upcoming.map((task) => (
                  <li key={task.id}>
                    <Link
                      to="/tasks/$taskId"
                      params={{ taskId: task.id }}
                      className="focus-ring grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card"
                    >
                      <span className="flex w-10 flex-col items-center rounded-lg bg-secondary py-1 leading-none">
                        <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                          {task.due_at ? format(new Date(task.due_at), "EEE") : ""}
                        </span>
                        <span className="mt-0.5 font-display text-lg">{task.due_at ? format(new Date(task.due_at), "d") : ""}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{task.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {task.due_at ? format(new Date(task.due_at), "h:mm a") : ""} · {progressOf(subtasksFor(task.id)).done}/
                          {progressOf(subtasksFor(task.id)).total} steps
                        </span>
                      </span>
                      <PriorityBadge priority={task.priority} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
