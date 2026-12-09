import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AiBreakdown } from "@/components/tasks/AiBreakdown";
import { DueChip, MemberAvatar, PriorityBadge, ProgressRing, StatusBadge } from "@/components/tasks/bits";
import { DueDatePicker } from "@/components/tasks/DueDatePicker";
import { SubtaskList } from "@/components/tasks/SubtaskList";
import { TaskForm } from "@/components/tasks/TaskForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MEMBERS, PRIORITIES, STATUSES, isPriority, isStatus, memberById, statusMeta } from "@/lib/tasks/constants";
import { progressOf } from "@/lib/tasks/format";
import { useTasks } from "@/lib/tasks/store";

export const Route = createFileRoute("/_authenticated/tasks/$taskId")({
  head: () => ({
    meta: [
      { title: "Task Details — AI Task Management Assistant" },
      { name: "description", content: "Edit a task, track its steps and get suggestions for breaking it down." },
      { property: "og:title", content: "Task Details — AI Task Management Assistant" },
      { property: "og:description", content: "Edit a task, track its steps and get suggestions for breaking it down." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TaskDetails,
});

function TaskDetails() {
  const { taskId } = Route.useParams();
  const navigate = useNavigate();
  const { getTask, subtasksFor, updateTask, deleteTask, addSubtasks } = useTasks();
  const [editing, setEditing] = useState(false);
  const task = getTask(taskId);

  if (!task) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="eyebrow">Task not found</p>
        <h1 className="mt-3 font-display text-4xl">This task isn't here anymore</h1>
        <p className="mt-2 text-sm text-muted-foreground">It may have been deleted, or the link is out of date.</p>
        <Link
          to="/board"
          className="focus-ring mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to Task Board
        </Link>
      </div>
    );
  }

  const steps = subtasksFor(task.id);
  const progress = progressOf(steps);
  const now = new Date();
  const done = task.status === "done";
  const allStepsDone = progress.total > 0 && progress.done === progress.total;
  const owner = memberById(task.owner_id);
  const nextStep = steps.find((s) => !s.completed);

  const remove = () => {
    deleteTask(task.id);
    toast("Task deleted", { description: task.title });
    void navigate({ to: "/board" });
  };

  return (
    <div className="space-y-7">
      <Link to="/board" className="focus-ring inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Task Board
      </Link>

      <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
            <DueChip dueAt={task.due_at} now={now} done={done} />
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">{task.title}</h1>
          {task.description ? (
            <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{task.description}</p>
          ) : (
            <p className="mt-3 text-sm italic text-muted-foreground/80">No description yet.</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" onClick={() => setEditing(true)} className="h-10 rounded-lg bg-card">
            <Pencil aria-hidden /> Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="h-10 rounded-lg bg-card text-destructive hover:bg-destructive/10 hover:text-destructive">
                <Trash2 aria-hidden /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this task?</AlertDialogTitle>
                <AlertDialogDescription>
                  "{task.title}" and its {progress.total} {progress.total === 1 ? "step" : "steps"} will be removed. This can't be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep task</AlertDialogCancel>
                <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete task
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {allStepsDone && !done ? (
            <div className="grid animate-rise grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-ink p-4 text-ink-foreground">
              <p className="min-w-0 text-sm">
                <span className="font-semibold">Every step is checked off.</span>{" "}
                <span className="text-ink-muted">Ready to call this done?</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  updateTask(task.id, { status: "done" });
                  toast.success("Marked as done", { description: task.title });
                }}
                className="focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-lime px-3 text-sm font-semibold text-lime-foreground"
              >
                <CheckCircle2 className="size-4" aria-hidden /> Mark done
              </button>
            </div>
          ) : null}

          <section aria-labelledby="steps-heading" className="surface p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 id="steps-heading" className="font-display text-3xl leading-none">Steps</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {progress.total === 0
                    ? "Small, checkable pieces of this task."
                    : nextStep
                      ? `Next up: ${nextStep.title}`
                      : "All steps complete."}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {progress.done}/{progress.total}
              </span>
            </div>
            <SubtaskList taskId={task.id} />
          </section>

          <AiBreakdown
            title={task.title}
            description={task.description}
            existingTitles={steps.map((s) => s.title)}
            onAccept={(titles) => {
              addSubtasks(task.id, titles);
              toast.success(`${titles.length} ${titles.length === 1 ? "step" : "steps"} added`);
            }}
          />
        </div>

        <aside aria-label="Task properties" className="space-y-5 xl:sticky xl:top-8">
          <div className="surface flex items-center gap-5 p-5">
            <ProgressRing pct={progress.pct} size={96} stroke={9} label={`${progress.pct}% of steps complete`}>
              <span className="font-display text-2xl leading-none">{progress.pct}%</span>
            </ProgressRing>
            <div className="min-w-0">
              <p className="eyebrow">Progress</p>
              <p className="mt-1.5 text-sm font-medium">
                {progress.total === 0 ? "No steps yet" : `${progress.done} of ${progress.total} steps done`}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{statusMeta(task.status).hint}</p>
            </div>
          </div>

          <div className="surface space-y-4 p-5">
            <div>
              <label htmlFor="detail-status" className="eyebrow">Status</label>
              <Select
                value={task.status}
                onValueChange={(v) => {
                  if (isStatus(v)) updateTask(task.id, { status: v });
                }}
              >
                <SelectTrigger id="detail-status" className="mt-1.5 h-10 rounded-lg bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="detail-priority" className="eyebrow">Priority</label>
              <Select
                value={task.priority}
                onValueChange={(v) => {
                  if (isPriority(v)) updateTask(task.id, { priority: v });
                }}
              >
                <SelectTrigger id="detail-priority" className="mt-1.5 h-10 rounded-lg bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="detail-due" className="eyebrow">Due date</label>
              <DueDatePicker id="detail-due" value={task.due_at} onChange={(v) => updateTask(task.id, { due_at: v })} className="mt-1.5" />
            </div>
            <div>
              <label htmlFor="detail-owner" className="eyebrow">Owner</label>
              <Select value={task.owner_id} onValueChange={(v) => updateTask(task.id, { owner_id: v })}>
                <SelectTrigger id="detail-owner" className="mt-1.5 h-10 rounded-lg bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEMBERS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {owner ? (
                <p className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <MemberAvatar ownerId={owner.id} size="sm" /> {owner.role}
                </p>
              ) : null}
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-normal">Edit task</DialogTitle>
            <DialogDescription>Change the details. Steps are kept as they are.</DialogDescription>
          </DialogHeader>
          <TaskForm
            key={editing ? "open" : "closed"}
            initial={{
              owner_id: task.owner_id,
              title: task.title,
              description: task.description,
              due_at: task.due_at,
              priority: task.priority,
              status: task.status,
            }}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={(input) => {
              updateTask(task.id, input);
              setEditing(false);
              toast.success("Changes saved");
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
