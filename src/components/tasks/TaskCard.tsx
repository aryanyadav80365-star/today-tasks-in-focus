import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ListChecks, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STATUSES } from "@/lib/tasks/constants";
import { progressOf } from "@/lib/tasks/format";
import type { Status, Subtask, Task } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";
import { DueChip, MemberAvatar, PriorityBadge, ProgressBar } from "./bits";

export function TaskCard({
  task,
  subtasks,
  now,
  onMove,
  onDelete,
  draggable = false,
  onDragStart,
  onDragEnd,
  dragging = false,
}: {
  task: Task;
  subtasks: Subtask[];
  now: Date;
  onMove: (status: Status) => void;
  onDelete: () => void;
  draggable?: boolean;
  onDragStart?: (() => void) | undefined;
  onDragEnd?: (() => void) | undefined;
  dragging?: boolean;
}) {
  const progress = progressOf(subtasks);
  const done = task.status === "done";

  return (
    <article
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart?.();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative rounded-2xl border bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift",
        draggable && "cursor-grab active:cursor-grabbing",
        dragging && "rotate-1 opacity-50",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${task.title}`}
            className="focus-ring relative z-10 -mr-1.5 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Move to</DropdownMenuLabel>
            {STATUSES.map((s) => (
              <DropdownMenuItem key={s.id} disabled={s.id === task.status} onSelect={() => onMove(s.id)}>
                <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
                {s.label}
                {s.id === task.status ? <Check className="ml-auto size-3.5" aria-hidden /> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/tasks/$taskId" params={{ taskId: task.id }}>
                <ArrowRight className="size-4" aria-hidden /> Open details
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="size-4" aria-hidden /> Delete task
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <h3 className="mt-2.5 text-[15px] font-medium leading-snug">
        <Link
          to="/tasks/$taskId"
          params={{ taskId: task.id }}
          draggable={false}
          className={cn(
            "rounded-sm outline-hidden after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
            done && "text-muted-foreground line-through decoration-muted-foreground/40",
          )}
        >
          {task.title}
        </Link>
      </h3>
      {task.description ? (
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{task.description}</p>
      ) : null}

      {progress.total > 0 ? (
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <ListChecks className="size-3.5" aria-hidden />
              {progress.done} of {progress.total} steps
            </span>
            <span className="font-mono">{progress.pct}%</span>
          </div>
          <ProgressBar
            pct={progress.pct}
            label={`${progress.done} of ${progress.total} steps done`}
            tone={progress.pct === 100 ? "bg-primary" : "bg-primary/80"}
          />
        </div>
      ) : (
        <p className="mt-3.5 text-[11px] text-muted-foreground/90">No steps yet — open to break it down</p>
      )}

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <DueChip dueAt={task.due_at} now={now} done={done} />
        <MemberAvatar ownerId={task.owner_id} size="sm" />
      </div>
    </article>
  );
}
