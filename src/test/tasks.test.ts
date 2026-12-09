import { describe, expect, it } from "vitest";
import { suggestBreakdown } from "@/lib/tasks/ai-breakdown";
import { progressOf } from "@/lib/tasks/format";
import { tasksReducer, type TasksState } from "@/lib/tasks/reducer";
import { makeSeed } from "@/lib/tasks/seed";
import type { TaskInput } from "@/lib/tasks/types";
import { validateTaskInput } from "@/lib/tasks/validation";

const valid: TaskInput = {
  owner_id: "u-maya",
  title: "Write lab report",
  description: "",
  due_at: null,
  priority: "medium",
  status: "todo",
};

const state = (): TasksState => makeSeed(new Date("2026-12-09T10:00:00"));

describe("task rules", () => {
  it("rejects a blank task title", () => {
    const result = validateTaskInput({ ...valid, title: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.title).toMatch(/can't be blank/);
  });

  it("rejects a title that is only spaces", () => {
    expect(validateTaskInput({ ...valid, title: "   \t " }).ok).toBe(false);
  });

  it("accepts a titled task and trims the title", () => {
    const result = validateTaskInput({ ...valid, title: "  Write lab report  " });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.title).toBe("Write lab report");
  });

  it("deleting a task deletes its subtasks too", () => {
    const next = tasksReducer(state(), { type: "deleteTask", id: "t-1" });
    expect(next.tasks.some((t) => t.id === "t-1")).toBe(false);
    expect(next.subtasks.some((s) => s.task_id === "t-1")).toBe(false);
  });

  it("keeps subtasks in sequence 1..n when steps are added, moved and removed", () => {
    let next = tasksReducer(state(), {
      type: "addSubtasks",
      task_id: "t-2",
      items: [{ id: "new-1", title: "Submit on the portal" }],
    });
    next = tasksReducer(next, { type: "moveSubtask", id: "new-1", direction: -1 });
    next = tasksReducer(next, { type: "deleteSubtask", id: "t-2-s1" });
    const steps = next.subtasks.filter((s) => s.task_id === "t-2").sort((a, b) => a.sequence - b.sequence);
    expect(steps.map((s) => s.sequence)).toEqual([1, 2, 3, 4]);
    expect(steps[2]?.id).toBe("new-1");
  });

  it("breaks a large assignment into several small steps and reports progress", () => {
    const plan = suggestBreakdown("Research paper on solar storage", "2,500 words");
    expect(plan.steps.length).toBeGreaterThanOrEqual(3);
    expect(plan.steps.every((s) => s.title.trim().length > 0)).toBe(true);
    const steps = state().subtasks.filter((s) => s.task_id === "t-1");
    expect(progressOf(steps)).toEqual({ total: 6, done: 3, pct: 50 });
  });
});
