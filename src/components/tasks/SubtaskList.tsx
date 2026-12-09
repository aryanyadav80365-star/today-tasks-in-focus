import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useTasks } from "@/lib/tasks/store";
import type { Subtask } from "@/lib/tasks/types";
import { SUBTASK_MAX, subtaskTitleSchema } from "@/lib/tasks/validation";
import { cn } from "@/lib/utils";

const iconButton =
  "focus-ring inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30";

function SubtaskRow({ step, isFirst, isLast }: { step: Subtask; isFirst: boolean; isLast: boolean }) {
  const { toggleSubtask, renameSubtask, deleteSubtask, moveSubtask } = useTasks();
  const [draft, setDraft] = useState(step.title);
  useEffect(() => setDraft(step.title), [step.title]);

  const commit = () => {
    const parsed = subtaskTitleSchema.safeParse(draft);
    if (parsed.success && parsed.data !== step.title) renameSubtask(step.id, parsed.data);
    else setDraft(step.title);
  };

  return (
    <li className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-card px-3 py-1.5 transition-colors hover:border-primary/25">
      <div className="flex items-center gap-2.5">
        <span className="w-5 text-right font-mono text-[11px] text-muted-foreground" aria-hidden>
          {String(step.sequence).padStart(2, "0")}
        </span>
        <Checkbox
          checked={step.completed}
          onCheckedChange={() => toggleSubtask(step.id)}
          aria-label={`${step.completed ? "Mark not done" : "Mark done"}: ${step.title}`}
          className="size-5 rounded-full"
        />
      </div>
      <input
        value={draft}
        maxLength={SUBTASK_MAX}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(step.title);
            e.currentTarget.blur();
          }
        }}
        aria-label={`Step ${step.sequence} title`}
        className={cn(
          "focus-ring min-w-0 truncate rounded-sm bg-transparent py-1.5 text-sm transition-colors",
          step.completed && "text-muted-foreground line-through decoration-muted-foreground/50",
        )}
      />
      <div className="flex items-center">
        <button type="button" className={iconButton} disabled={isFirst} onClick={() => moveSubtask(step.id, -1)} aria-label={`Move step ${step.sequence} up`}>
          <ArrowUp className="size-4" aria-hidden />
        </button>
        <button type="button" className={iconButton} disabled={isLast} onClick={() => moveSubtask(step.id, 1)} aria-label={`Move step ${step.sequence} down`}>
          <ArrowDown className="size-4" aria-hidden />
        </button>
        <button type="button" className={cn(iconButton, "hover:bg-urgent/10 hover:text-urgent")} onClick={() => deleteSubtask(step.id)} aria-label={`Delete step ${step.sequence}`}>
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

export function SubtaskList({ taskId }: { taskId: string }) {
  const { subtasksFor, addSubtasks } = useTasks();
  const steps = subtasksFor(taskId);
  const [draft, setDraft] = useState("");

  const add = (e: FormEvent) => {
    e.preventDefault();
    const parsed = subtaskTitleSchema.safeParse(draft);
    if (!parsed.success) return;
    addSubtasks(taskId, [parsed.data]);
    setDraft("");
  };

  return (
    <div>
      {steps.length > 0 ? (
        <ol className="space-y-2">
          {steps.map((step, i) => (
            <SubtaskRow key={step.id} step={step} isFirst={i === 0} isLast={i === steps.length - 1} />
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
          No steps yet. Add one below, or ask for suggestions.
        </p>
      )}
      <form onSubmit={add} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          value={draft}
          maxLength={SUBTASK_MAX}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a step…"
          aria-label="New step"
          className="focus-ring h-10 min-w-0 rounded-lg border border-input bg-card px-3 text-sm shadow-xs placeholder:text-muted-foreground/70"
        />
        <Button type="submit" variant="outline" disabled={draft.trim().length === 0} className="h-10 rounded-lg bg-card">
          <Plus aria-hidden /> Add step
        </Button>
      </form>
    </div>
  );
}
