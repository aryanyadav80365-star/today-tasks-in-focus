import { useCallback, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AiBreakdown } from "@/components/tasks/AiBreakdown";
import { DueChip, MemberAvatar, PageHeader, PriorityBadge, StatusBadge } from "@/components/tasks/bits";
import { TaskForm } from "@/components/tasks/TaskForm";
import { CURRENT_USER_ID, isStatus } from "@/lib/tasks/constants";
import { useTasks } from "@/lib/tasks/store";
import type { TaskInput } from "@/lib/tasks/types";
import { SUBTASK_MAX, subtaskTitleSchema } from "@/lib/tasks/validation";

export const Route = createFileRoute("/_authenticated/tasks/new")({
  validateSearch: z.object({ status: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "New Task — AI Task Management Assistant" },
      { name: "description", content: "Add a task with a due date and priority, and plan its first small steps." },
      { property: "og:title", content: "New Task — AI Task Management Assistant" },
      { property: "og:description", content: "Add a task with a due date and priority, and plan its first small steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewTask,
});

function NewTask() {
  const { status } = Route.useSearch();
  const navigate = useNavigate();
  const { createTask } = useTasks();

  const [initial] = useState<TaskInput>(() => {
    const due = new Date();
    due.setDate(due.getDate() + 3);
    due.setHours(17, 0, 0, 0);
    return {
      owner_id: CURRENT_USER_ID,
      title: "",
      description: "",
      due_at: due.toISOString(),
      priority: "medium",
      status: isStatus(status) ? status : "todo",
    };
  });
  const [draft, setDraft] = useState<TaskInput>(initial);
  const [steps, setSteps] = useState<string[]>([]);
  const [stepDraft, setStepDraft] = useState("");
  const onValuesChange = useCallback((values: TaskInput) => setDraft(values), []);

  const addStep = (e: FormEvent) => {
    e.preventDefault();
    const parsed = subtaskTitleSchema.safeParse(stepDraft);
    if (!parsed.success) return;
    setSteps((list) => [...list, parsed.data]);
    setStepDraft("");
  };

  const submit = (input: TaskInput) => {
    const task = createTask(input, steps);
    toast.success("Task created", { description: task.title });
    void navigate({ to: "/tasks/$taskId", params: { taskId: task.id } });
  };

  return (
    <div className="space-y-7">
      <Link to="/board" className="focus-ring inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Task Board
      </Link>
      <PageHeader
        eyebrow="New task"
        title="What needs doing?"
        lead="Name it, give it a deadline, then split it into steps small enough to finish in one sitting."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="surface p-5 sm:p-7">
          <TaskForm
            initial={initial}
            submitLabel={steps.length > 0 ? `Create task with ${steps.length} ${steps.length === 1 ? "step" : "steps"}` : "Create task"}
            onSubmit={submit}
            onCancel={() => void navigate({ to: "/board" })}
            onValuesChange={onValuesChange}
          />
        </div>

        <div className="space-y-5 xl:sticky xl:top-8">
          <AiBreakdown
            title={draft.title}
            description={draft.description}
            existingTitles={steps}
            acceptVerb="Use"
            onAccept={(titles) => setSteps((list) => [...list, ...titles])}
          />

          <section aria-label="Preview" className="surface p-5">
            <p className="eyebrow">Preview</p>
            <div className="mt-3 rounded-2xl border bg-background/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={draft.priority} />
                <StatusBadge status={draft.status} />
              </div>
              <p className={draft.title.trim() ? "mt-3 font-display text-2xl leading-tight" : "mt-3 font-display text-2xl leading-tight text-muted-foreground/60"}>
                {draft.title.trim() || "Untitled task"}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <DueChip dueAt={draft.due_at} now={new Date()} />
                <MemberAvatar ownerId={draft.owner_id} size="sm" />
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold">Steps</h2>
              <span className="font-mono text-[11px] text-muted-foreground">{steps.length} planned</span>
            </div>
            {steps.length > 0 ? (
              <ol className="mt-2 space-y-1.5">
                {steps.map((step, i) => (
                  <li key={`${i}-${step}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg border bg-card px-3 py-1.5 text-sm">
                    <span className="font-mono text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 truncate">{step}</span>
                    <button
                      type="button"
                      onClick={() => setSteps((list) => list.filter((_, j) => j !== i))}
                      aria-label={`Remove step ${i + 1}`}
                      className="focus-ring inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Optional. Add your own or use the suggestions above.</p>
            )}
            <form onSubmit={addStep} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input
                value={stepDraft}
                maxLength={SUBTASK_MAX}
                onChange={(e) => setStepDraft(e.target.value)}
                placeholder="Add a step…"
                aria-label="New step"
                className="focus-ring h-9 min-w-0 rounded-lg border border-input bg-card px-3 text-sm placeholder:text-muted-foreground/70"
              />
              <button
                type="submit"
                disabled={stepDraft.trim().length === 0}
                aria-label="Add step"
                className="focus-ring inline-flex size-9 items-center justify-center rounded-lg border border-input bg-card transition-colors hover:bg-accent disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
