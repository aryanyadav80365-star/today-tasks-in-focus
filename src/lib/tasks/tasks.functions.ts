import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { suggestBreakdown, type Breakdown } from "./ai-breakdown";
import { aiBreakdown } from "./ai-breakdown.server";
import { makeSeed } from "./seed";
import {
  addSubtasksSchema,
  createTaskSchema,
  idOnlySchema,
  reorderSubtasksSchema,
  subtaskRowSchema,
  suggestStepsSchema,
  taskRowSchema,
  updateSubtaskSchema,
  updateTaskSchema,
} from "./validation";

// Every function runs as the signed-in user (requireSupabaseAuth), so row-level security decides
// which rows it can see or change. Inputs are validated again here, whatever the browser checked.

const TASK_COLUMNS = "id, owner_id, title, description, due_at, priority, status";
const SUBTASK_COLUMNS = "id, task_id, title, completed, sequence";

function fail(action: string, error: { message: string; code?: string }): never {
  console.error(`[tasks] ${action} failed`, error.code, error.message);
  throw new Error(`Could not ${action}. Please try again.`);
}

export const listTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const [tasks, subtasks] = await Promise.all([
      supabase.from("tasks").select(TASK_COLUMNS).order("created_at", { ascending: true }).limit(1000),
      supabase.from("subtasks").select(SUBTASK_COLUMNS).order("sequence", { ascending: true }).limit(10000),
    ]);
    if (tasks.error) fail("load your tasks", tasks.error);
    if (subtasks.error) fail("load your steps", subtasks.error);
    return {
      tasks: z.array(taskRowSchema).parse(tasks.data),
      subtasks: z.array(subtaskRowSchema).parse(subtasks.data),
    };
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => createTaskSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("tasks").insert({ id: data.id, owner_id: userId, ...data.task });
    if (error) fail("save the task", error);
    if (data.subtasks.length > 0) {
      const rows = data.subtasks.map((s, i) => ({ ...s, task_id: data.id, sequence: i + 1 }));
      const steps = await supabase.from("subtasks").insert(rows);
      if (steps.error) {
        await supabase.from("tasks").delete().eq("id", data.id);
        fail("save the task's steps", steps.error);
      }
    }
    return { id: data.id };
  });

export const updateTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => updateTaskSchema.parse(d))
  .handler(async ({ data, context }) => {
    const patch: TablesUpdate<"tasks"> = {};
    const p = data.patch;
    if (p.title !== undefined) patch.title = p.title;
    if (p.description !== undefined) patch.description = p.description;
    if (p.due_at !== undefined) patch.due_at = p.due_at;
    if (p.priority !== undefined) patch.priority = p.priority;
    if (p.status !== undefined) patch.status = p.status;
    if (Object.keys(patch).length === 0) return { id: data.id };
    const { data: rows, error } = await context.supabase.from("tasks").update(patch).eq("id", data.id).select("id");
    if (error) fail("update the task", error);
    if (rows.length === 0) throw new Error("That task no longer exists.");
    return { id: data.id };
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => idOnlySchema.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("tasks").delete().eq("id", data.id);
    if (error) fail("delete the task", error);
    return { id: data.id };
  });

export const addSubtasks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => addSubtasksSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const task = await supabase.from("tasks").select("id").eq("id", data.task_id).maybeSingle();
    if (task.error) fail("add the steps", task.error);
    if (!task.data) throw new Error("That task no longer exists.");
    const last = await supabase
      .from("subtasks")
      .select("sequence")
      .eq("task_id", data.task_id)
      .order("sequence", { ascending: false })
      .limit(1);
    if (last.error) fail("add the steps", last.error);
    const start = last.data[0]?.sequence ?? 0;
    const rows = data.items.map((item, i) => ({
      id: item.id,
      task_id: data.task_id,
      title: item.title,
      sequence: start + i + 1,
    }));
    const { error } = await supabase.from("subtasks").insert(rows);
    if (error) fail("add the steps", error);
    return { count: rows.length };
  });

export const updateSubtask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => updateSubtaskSchema.parse(d))
  .handler(async ({ data, context }) => {
    const patch: TablesUpdate<"subtasks"> = {};
    if (data.title !== undefined) patch.title = data.title;
    if (data.completed !== undefined) patch.completed = data.completed;
    if (Object.keys(patch).length === 0) return { id: data.id };
    const { data: rows, error } = await context.supabase.from("subtasks").update(patch).eq("id", data.id).select("id");
    if (error) fail("update the step", error);
    if (rows.length === 0) throw new Error("That step no longer exists.");
    return { id: data.id };
  });

export const deleteSubtask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => idOnlySchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const removed = await supabase.from("subtasks").delete().eq("id", data.id).select("task_id");
    if (removed.error) fail("delete the step", removed.error);
    const taskId = removed.data[0]?.task_id;
    if (!taskId) return { id: data.id };
    // Close the gap so the remaining steps stay numbered 1..n.
    const rest = await supabase.from("subtasks").select("id").eq("task_id", taskId).order("sequence", { ascending: true });
    if (rest.error) fail("renumber the steps", rest.error);
    if (rest.data.length > 0) {
      const { error } = await supabase.rpc("resequence_subtasks", { p_task_id: taskId, p_ids: rest.data.map((r) => r.id) });
      if (error) fail("renumber the steps", error);
    }
    return { id: data.id };
  });

export const reorderSubtasks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => reorderSubtasksSchema.parse(d))
  .handler(async ({ data, context }) => {
    if (new Set(data.ids).size !== data.ids.length) throw new Error("Each step can appear only once in the order.");
    const { error } = await context.supabase.rpc("resequence_subtasks", { p_task_id: data.task_id, p_ids: data.ids });
    if (error) fail("reorder the steps", error);
    return { count: data.ids.length };
  });

/** Replaces the signed-in user's tasks with the sample set. Only runs when the user asks for it. */
export const loadSampleData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const seed = makeSeed(new Date());
    const ids = new Map(seed.tasks.map((t) => [t.id, crypto.randomUUID()]));
    const cleared = await supabase.from("tasks").delete().eq("owner_id", userId);
    if (cleared.error) fail("clear your tasks", cleared.error);
    const tasks = await supabase
      .from("tasks")
      .insert(seed.tasks.map((t) => ({ ...t, id: ids.get(t.id) ?? crypto.randomUUID(), owner_id: userId })));
    if (tasks.error) fail("load the sample tasks", tasks.error);
    const rows = seed.subtasks.flatMap((s) => {
      const task_id = ids.get(s.task_id);
      return task_id
        ? [{ id: crypto.randomUUID(), task_id, title: s.title, completed: s.completed, sequence: s.sequence }]
        : [];
    });
    const steps = await supabase.from("subtasks").insert(rows);
    if (steps.error) fail("load the sample steps", steps.error);
    return { tasks: seed.tasks.length, subtasks: rows.length };
  });

export const suggestSteps = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => suggestStepsSchema.parse(d))
  .handler(async ({ data }): Promise<Breakdown> => {
    const fromModel = await aiBreakdown(data.title, data.description, data.variant, data.existingTitles);
    return fromModel ?? suggestBreakdown(data.title, data.description, data.variant, data.existingTitles);
  });
