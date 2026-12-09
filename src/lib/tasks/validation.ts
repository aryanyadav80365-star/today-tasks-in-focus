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
