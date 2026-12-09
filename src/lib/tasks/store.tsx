import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { z } from "zod";
import { tasksReducer, type TasksState } from "./reducer";
import { makeSeed } from "./seed";
import { PRIORITY_IDS, STATUS_IDS, type Subtask, type Task, type TaskInput } from "./types";

// Frontend-only persistence: everything lives in this browser. Swapping in a real backend means
// replacing the load/save effects and the action bodies below; components only use useTasks().
const STORAGE_KEY = "ai-task-assistant:v1";

const storedSchema = z.object({
  tasks: z.array(
    z.object({
      id: z.string(),
      owner_id: z.string(),
      title: z.string(),
      description: z.string(),
      due_at: z.string().nullable(),
      priority: z.enum(PRIORITY_IDS),
      status: z.enum(STATUS_IDS),
    }),
  ),
  subtasks: z.array(
    z.object({
      id: z.string(),
      task_id: z.string(),
      title: z.string(),
      completed: z.boolean(),
      sequence: z.number(),
    }),
  ),
});

function loadState(): TasksState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = storedSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    }
  } catch {
    // Unreadable storage falls back to the sample data.
  }
  return makeSeed(new Date());
}

interface TasksContextValue {
  ready: boolean;
  tasks: Task[];
  subtasks: Subtask[];
  getTask: (id: string) => Task | undefined;
  subtasksFor: (taskId: string) => Subtask[];
  createTask: (input: TaskInput, stepTitles?: string[]) => Task;
  restoreTask: (task: Task, subtasks: Subtask[]) => void;
  updateTask: (id: string, patch: Partial<TaskInput>) => void;
  deleteTask: (id: string) => void;
  addSubtasks: (taskId: string, titles: string[]) => void;
  toggleSubtask: (id: string) => void;
  renameSubtask: (id: string, title: string) => void;
  deleteSubtask: (id: string) => void;
  moveSubtask: (id: string, direction: -1 | 1) => void;
  resetToSample: () => void;
}

const TasksContext = createContext<TasksContextValue | null>(null);

const newId = () => crypto.randomUUID();

export function TasksProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(tasksReducer, { tasks: [], subtasks: [] });
  // Storage and "now" only exist in the browser, so the first render is empty on server and client alike.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    dispatch({ type: "hydrate", state: loadState() });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the session still works in memory.
    }
  }, [ready, state]);

  const byTask = useMemo(() => {
    const map = new Map<string, Subtask[]>();
    for (const s of state.subtasks) {
      const list = map.get(s.task_id);
      if (list) list.push(s);
      else map.set(s.task_id, [s]);
    }
    for (const list of map.values()) list.sort((a, b) => a.sequence - b.sequence);
    return map;
  }, [state.subtasks]);

  const getTask = useCallback((id: string) => state.tasks.find((t) => t.id === id), [state.tasks]);
  const subtasksFor = useCallback((taskId: string) => byTask.get(taskId) ?? [], [byTask]);

  const value = useMemo<TasksContextValue>(
    () => ({
      ready,
      tasks: state.tasks,
      subtasks: state.subtasks,
      getTask,
      subtasksFor,
      createTask: (input, stepTitles = []) => {
        const task: Task = { id: newId(), ...input };
        const subtasks: Subtask[] = stepTitles.map((title, i) => ({
          id: newId(),
          task_id: task.id,
          title,
          completed: false,
          sequence: i + 1,
        }));
        dispatch({ type: "addTask", task, subtasks });
        return task;
      },
      restoreTask: (task, subtasks) => dispatch({ type: "addTask", task, subtasks }),
      updateTask: (id, patch) => dispatch({ type: "updateTask", id, patch }),
      deleteTask: (id) => dispatch({ type: "deleteTask", id }),
      addSubtasks: (taskId, titles) =>
        dispatch({ type: "addSubtasks", task_id: taskId, items: titles.map((title) => ({ id: newId(), title })) }),
      toggleSubtask: (id) => dispatch({ type: "toggleSubtask", id }),
      renameSubtask: (id, title) => dispatch({ type: "renameSubtask", id, title }),
      deleteSubtask: (id) => dispatch({ type: "deleteSubtask", id }),
      moveSubtask: (id, direction) => dispatch({ type: "moveSubtask", id, direction }),
      resetToSample: () => dispatch({ type: "hydrate", state: makeSeed(new Date()) }),
    }),
    [ready, state, getTask, subtasksFor],
  );

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error("useTasks must be used inside <TasksProvider>");
  return ctx;
}
