// Record shapes follow the project brief exactly:
// tasks(id, owner_id, title, description, due_at, priority, status)
// subtasks(id, task_id, title, completed, sequence)

export const PRIORITY_IDS = ["low", "medium", "high", "urgent"] as const;
export const STATUS_IDS = ["todo", "in_progress", "review", "done"] as const;

export type Priority = (typeof PRIORITY_IDS)[number];
export type Status = (typeof STATUS_IDS)[number];

export interface Task {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  /** ISO timestamp, or null when the task has no deadline. */
  due_at: string | null;
  priority: Priority;
  status: Status;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
  /** 1-based position inside its task. */
  sequence: number;
}

export type TaskInput = Omit<Task, "id">;

export interface Member {
  id: string;
  name: string;
  initials: string;
  role: string;
  /** Avatar colour classes. */
  tone: string;
}
