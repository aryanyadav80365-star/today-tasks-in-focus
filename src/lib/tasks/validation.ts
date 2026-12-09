import { z } from "zod";
import { PRIORITY_IDS, STATUS_IDS } from "./types";

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;
export const SUBTASK_MAX = 160;

export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "Give the task a title — it can't be blank." })
    .max(TITLE_MAX, { message: `Keep the title under ${TITLE_MAX} characters.` }),
  description: z
    .string()
    .trim()
    .max(DESCRIPTION_MAX, { message: `Keep the description under ${DESCRIPTION_MAX} characters.` }),
  due_at: z.string().nullable(),
  priority: z.enum(PRIORITY_IDS),
  status: z.enum(STATUS_IDS),
  owner_id: z.string().min(1, { message: "Choose who owns this task." }),
});

export const subtaskTitleSchema = z
  .string()
  .trim()
  .min(1, { message: "A step needs a name." })
  .max(SUBTASK_MAX, { message: `Keep each step under ${SUBTASK_MAX} characters.` });

export type TaskFieldErrors = Partial<Record<"title" | "description" | "owner_id", string>>;

export function validateTaskInput(input: unknown) {
  const result = taskInputSchema.safeParse(input);
  if (result.success) return { ok: true as const, data: result.data };
  const errors: TaskFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if ((key === "title" || key === "description" || key === "owner_id") && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { ok: false as const, errors };
}

// ---- Server-side input schemas (also safe to import in the browser) ----

const idSchema = z.uuid();

/** What the server accepts for a task. owner_id is never taken from the client: the server uses the signed-in user. */
export const taskWriteSchema = z.object({
  title: taskInputSchema.shape.title,
  description: taskInputSchema.shape.description,
  due_at: z.iso.datetime({ offset: true }).nullable(),
  priority: z.enum(PRIORITY_IDS),
  status: z.enum(STATUS_IDS),
});

export const createTaskSchema = z.object({
  id: idSchema,
  task: taskWriteSchema,
  subtasks: z
    .array(z.object({ id: idSchema, title: subtaskTitleSchema, completed: z.boolean() }))
    .max(50, { message: "A task can start with at most 50 steps." }),
});

export const updateTaskSchema = z.object({ id: idSchema, patch: taskWriteSchema.partial() });

export const idOnlySchema = z.object({ id: idSchema });

export const addSubtasksSchema = z.object({
  task_id: idSchema,
  items: z.array(z.object({ id: idSchema, title: subtaskTitleSchema })).min(1).max(50),
});

export const updateSubtaskSchema = z.object({
  id: idSchema,
  title: subtaskTitleSchema.optional(),
  completed: z.boolean().optional(),
});

export const reorderSubtasksSchema = z.object({ task_id: idSchema, ids: z.array(idSchema).min(1).max(200) });

export const suggestStepsSchema = z.object({
  title: taskInputSchema.shape.title,
  description: z.string().max(DESCRIPTION_MAX),
  variant: z.number().int().min(0).max(1000),
  existingTitles: z.array(z.string().max(SUBTASK_MAX)).max(200),
});

export const taskRowSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  title: z.string(),
  description: z.string(),
  due_at: z.string().nullable(),
  priority: z.enum(PRIORITY_IDS),
  status: z.enum(STATUS_IDS),
});

export const subtaskRowSchema = z.object({
  id: z.string(),
  task_id: z.string(),
  title: z.string(),
  completed: z.boolean(),
  sequence: z.number(),
});
