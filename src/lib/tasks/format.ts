import { differenceInCalendarDays, differenceInHours, format } from "date-fns";
import { priorityMeta } from "./constants";
import type { Subtask, Task } from "./types";

export type DueTone = "overdue" | "today" | "soon" | "later" | "none" | "done";

export function dueInfo(due_at: string | null, now: Date, done = false): { label: string; tone: DueTone } {
  if (!due_at) return { label: "No due date", tone: "none" };
  const due = new Date(due_at);
  if (done) return { label: format(due, "d MMM"), tone: "done" };
  if (due.getTime() < now.getTime()) {
    const hours = Math.max(1, differenceInHours(now, due));
    return { label: hours < 24 ? `Overdue ${hours}h` : `Overdue ${Math.floor(hours / 24)}d`, tone: "overdue" };
  }
  const days = differenceInCalendarDays(due, now);
  const time = format(due, "h:mm a");
  if (days === 0) return { label: `Today, ${time}`, tone: "today" };
  if (days === 1) return { label: `Tomorrow, ${time}`, tone: "soon" };
  if (days < 7) return { label: format(due, "EEE, h:mm a"), tone: "later" };
  return { label: format(due, "d MMM"), tone: "later" };
}

export function progressOf(subtasks: Subtask[]) {
  const total = subtasks.length;
  const done = subtasks.filter((s) => s.completed).length;
  return { total, done, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Soonest deadline first, tasks without one last, then by priority. */
export function byUrgency(a: Task, b: Task) {
  const at = a.due_at ? new Date(a.due_at).getTime() : Number.POSITIVE_INFINITY;
  const bt = b.due_at ? new Date(b.due_at).getTime() : Number.POSITIVE_INFINITY;
  if (at !== bt) return at - bt;
  return priorityMeta(a.priority).rank - priorityMeta(b.priority).rank;
}

export function isOverdue(task: Task, now: Date) {
  return task.status !== "done" && task.due_at !== null && new Date(task.due_at).getTime() < now.getTime();
}

export function isDueToday(task: Task, now: Date) {
  return task.due_at !== null && differenceInCalendarDays(new Date(task.due_at), now) === 0;
}
