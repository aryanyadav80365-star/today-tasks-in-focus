import type { Member, Priority, Status } from "./types";

// The signed-in person is the only member: every task belongs to its owner (row-level security).
// Set by the signed-in layout before any page renders.
export let CURRENT_USER_ID = "";

export const MEMBERS: Member[] = [];

export function initialsOf(name: string) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}` : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export function setSignedInMember(user: { id: string; name: string }) {
  CURRENT_USER_ID = user.id;
  MEMBERS.splice(0, MEMBERS.length, {
    id: user.id,
    name: user.name,
    initials: initialsOf(user.name),
    role: "You",
    tone: "bg-lime text-lime-foreground",
  });
}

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
