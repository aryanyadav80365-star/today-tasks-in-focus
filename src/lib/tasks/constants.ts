import type { Member, Priority, Status } from "./types";

export const CURRENT_USER_ID = "u-maya";

export const MEMBERS: Member[] = [
  { id: "u-maya", name: "Maya Iyer", initials: "MI", role: "You · Team lead", tone: "bg-lime text-lime-foreground" },
  { id: "u-rohan", name: "Rohan Mehta", initials: "RM", role: "Backend", tone: "bg-medium/15 text-medium" },
  { id: "u-sara", name: "Sara Khan", initials: "SK", role: "Design", tone: "bg-urgent/12 text-urgent" },
  { id: "u-dev", name: "Dev Patel", initials: "DP", role: "Testing", tone: "bg-high/15 text-high" },
];

export function memberById(id: string): Member | undefined {
  return MEMBERS.find((m) => m.id === id);
}

export const STATUSES: { id: Status; label: string; hint: string; dot: string }[] = [
  { id: "todo", label: "To do", hint: "Not started yet", dot: "bg-low" },
  { id: "in_progress", label: "In progress", hint: "Being worked on", dot: "bg-medium" },
  { id: "review", label: "In review", hint: "Waiting for a second look", dot: "bg-high" },
  { id: "done", label: "Done", hint: "Finished and checked", dot: "bg-primary" },
];

export const PRIORITIES: {
  id: Priority;
  label: string;
  rank: number;
  badge: string;
  dot: string;
  bar: string;
}[] = [
  { id: "urgent", label: "Urgent", rank: 0, badge: "bg-urgent/10 text-urgent", dot: "bg-urgent", bar: "bg-urgent" },
  { id: "high", label: "High", rank: 1, badge: "bg-high/12 text-high", dot: "bg-high", bar: "bg-high" },
  { id: "medium", label: "Medium", rank: 2, badge: "bg-medium/10 text-medium", dot: "bg-medium", bar: "bg-medium" },
  { id: "low", label: "Low", rank: 3, badge: "bg-low/12 text-low", dot: "bg-low", bar: "bg-low" },
];

export function statusMeta(id: Status) {
  return STATUSES.find((s) => s.id === id) ?? STATUSES[0]!;
}

export function priorityMeta(id: Priority) {
  return PRIORITIES.find((p) => p.id === id) ?? PRIORITIES[2]!;
}

export function isStatus(value: unknown): value is Status {
  return STATUSES.some((s) => s.id === value);
}

export function isPriority(value: unknown): value is Priority {
  return PRIORITIES.some((p) => p.id === value);
}
