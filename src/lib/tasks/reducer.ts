import type { Subtask, Task } from "./types";

export interface TasksState {
  tasks: Task[];
  subtasks: Subtask[];
}

export type TasksAction =
  | { type: "hydrate"; state: TasksState }
  | { type: "addTask"; task: Task; subtasks: Subtask[] }
  | { type: "updateTask"; id: string; patch: Partial<Omit<Task, "id">> }
  | { type: "deleteTask"; id: string }
  | { type: "addSubtasks"; task_id: string; items: { id: string; title: string }[] }
  | { type: "toggleSubtask"; id: string }
  | { type: "renameSubtask"; id: string; title: string }
  | { type: "deleteSubtask"; id: string }
  | { type: "moveSubtask"; id: string; direction: -1 | 1 };

function bySequence(a: Subtask, b: Subtask) {
  return a.sequence - b.sequence;
}

/** Rewrites one task's steps as 1..n in the given order, leaving other tasks' steps untouched. */
function resequence(all: Subtask[], task_id: string, ordered: Subtask[]): Subtask[] {
  const renumbered = ordered.map((s, i) => ({ ...s, sequence: i + 1 }));
  return [...all.filter((s) => s.task_id !== task_id), ...renumbered];
}

export function tasksReducer(state: TasksState, action: TasksAction): TasksState {
  switch (action.type) {
    case "hydrate":
      return action.state;

    case "addTask":
      return {
        tasks: [...state.tasks.filter((t) => t.id !== action.task.id), action.task],
        subtasks: [...state.subtasks.filter((s) => s.task_id !== action.task.id), ...action.subtasks],
      };

    case "updateTask":
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)),
      };

    case "deleteTask":
      // A task takes its steps with it: no orphaned subtasks.
      return {
        tasks: state.tasks.filter((t) => t.id !== action.id),
        subtasks: state.subtasks.filter((s) => s.task_id !== action.id),
      };

    case "addSubtasks": {
      if (!state.tasks.some((t) => t.id === action.task_id)) return state;
      const existing = state.subtasks.filter((s) => s.task_id === action.task_id).sort(bySequence);
      const added: Subtask[] = action.items.map((item) => ({
        id: item.id,
        task_id: action.task_id,
        title: item.title,
        completed: false,
        sequence: 0,
      }));
      return { ...state, subtasks: resequence(state.subtasks, action.task_id, [...existing, ...added]) };
    }

    case "toggleSubtask":
      return {
        ...state,
        subtasks: state.subtasks.map((s) => (s.id === action.id ? { ...s, completed: !s.completed } : s)),
      };

    case "renameSubtask":
      return {
        ...state,
        subtasks: state.subtasks.map((s) => (s.id === action.id ? { ...s, title: action.title } : s)),
      };

    case "deleteSubtask": {
      const target = state.subtasks.find((s) => s.id === action.id);
      if (!target) return state;
      const rest = state.subtasks.filter((s) => s.task_id === target.task_id && s.id !== target.id).sort(bySequence);
      return { ...state, subtasks: resequence(state.subtasks, target.task_id, rest) };
    }

    case "moveSubtask": {
      const target = state.subtasks.find((s) => s.id === action.id);
      if (!target) return state;
      const ordered = state.subtasks.filter((s) => s.task_id === target.task_id).sort(bySequence);
      const from = ordered.findIndex((s) => s.id === target.id);
      const to = from + action.direction;
      const neighbour = ordered[to];
      if (from < 0 || !neighbour) return state;
      ordered[to] = target;
      ordered[from] = neighbour;
      return { ...state, subtasks: resequence(state.subtasks, target.task_id, ordered) };
    }
  }
}
