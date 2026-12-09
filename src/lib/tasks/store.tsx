import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { tasksReducer, type TasksAction, type TasksState } from "./reducer";
import {
  addSubtasks as addSubtasksFn,
  createTask as createTaskFn,
  deleteSubtask as deleteSubtaskFn,
  deleteTask as deleteTaskFn,
  listTasks as listTasksFn,
  loadSampleData as loadSampleDataFn,
  reorderSubtasks as reorderSubtasksFn,
  updateSubtask as updateSubtaskFn,
  updateTask as updateTaskFn,
} from "./tasks.functions";
import type { Subtask, Task, TaskInput } from "./types";

// Backend-backed store. Each action updates the screen straight away (the pure reducer), then
// saves through a server function. Saves run one after another so they reach the database in the
// order they were made; when one fails the user is told and the real data is loaded again.

interface TasksContextValue {
  ready: boolean;
  /** True when the first load failed and nothing can be shown yet. */
  loadFailed: boolean;
  reload: () => void;
  /** True while changes are still on their way to the database. */
  saving: boolean;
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
  resetToSample: () => Promise<void>;
}

const TasksContext = createContext<TasksContextValue | null>(null);

const newId = () => crypto.randomUUID();

function messageOf(error: unknown) {
  return error instanceof Error && error.message ? error.message : "Please try again.";
}

export function TasksProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [state, dispatch] = useReducer(tasksReducer, { tasks: [], subtasks: [] });
  const [phase, setPhase] = useState<"loading" | "ready" | "failed">("loading");
  const stateRef = useRef<TasksState>(state);
  stateRef.current = state;
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [pending, setPending] = useState(0);

  const listTasks = useServerFn(listTasksFn);
  const createTaskRemote = useServerFn(createTaskFn);
  const updateTaskRemote = useServerFn(updateTaskFn);
  const deleteTaskRemote = useServerFn(deleteTaskFn);
  const addSubtasksRemote = useServerFn(addSubtasksFn);
  const updateSubtaskRemote = useServerFn(updateSubtaskFn);
  const deleteSubtaskRemote = useServerFn(deleteSubtaskFn);
  const reorderSubtasksRemote = useServerFn(reorderSubtasksFn);
  const loadSampleRemote = useServerFn(loadSampleDataFn);

  // Bumped by every local change and every load. A load that started before the latest bump is
  // out of date (it may not include a change made since), so its result is dropped.
  const epoch = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++epoch.current;
    const data = await listTasks();
    if (epoch.current !== mine) return false;
    dispatch({ type: "hydrate", state: data });
    return true;
  }, [listTasks]);

  const load = useCallback(() => {
    setPhase("loading");
    const mine = epoch.current + 1;
    refresh().then(
      (applied) => {
        if (applied) setPhase("ready");
      },
      () => {
        if (epoch.current === mine) setPhase("failed");
      },
    );
  }, [refresh]);

  useEffect(() => {
    load();
  }, [load, userId]);

  /** Applies a change on screen now and saves it in order; on failure, tells the user and reloads. */
  const save = useCallback(
    (what: string, action: TasksAction | null, remote: () => Promise<unknown>) => {
      epoch.current += 1;
      if (action) dispatch(action);
      setPending((n) => n + 1);
      queue.current = queue.current.then(async () => {
        try {
          await remote();
        } catch (error) {
          toast.error(`Couldn't ${what}`, { description: messageOf(error) });
          await refresh().catch(() => undefined);
        } finally {
          setPending((n) => n - 1);
        }
      });
    },
    [refresh],
  );

  // Closing or reloading the tab while saves are still queued would drop them: ask first.
  useEffect(() => {
    if (pending === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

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

  const value = useMemo<TasksContextValue>(() => {
    const sendTask = (what: string, task: Task, subtasks: Subtask[]) => {
      const ordered = [...subtasks].sort((a, b) => a.sequence - b.sequence);
      save(what, { type: "addTask", task, subtasks }, () =>
        createTaskRemote({
          data: {
            id: task.id,
            task: {
              title: task.title,
              description: task.description,
              due_at: task.due_at,
              priority: task.priority,
              status: task.status,
            },
            subtasks: ordered.map((s) => ({ id: s.id, title: s.title, completed: s.completed })),
          },
        }),
      );
    };

    return {
      ready: phase === "ready",
      loadFailed: phase === "failed",
      reload: load,
      saving: pending > 0,
      tasks: state.tasks,
      subtasks: state.subtasks,
      getTask,
      subtasksFor,
      createTask: (input, stepTitles = []) => {
        // The task always belongs to the signed-in user; the server enforces the same.
        const task: Task = { id: newId(), ...input, owner_id: userId };
        const subtasks: Subtask[] = stepTitles.map((title, i) => ({
          id: newId(),
          task_id: task.id,
          title,
          completed: false,
          sequence: i + 1,
        }));
        sendTask("save the task", task, subtasks);
        return task;
      },
      restoreTask: (task, subtasks) => sendTask("restore the task", task, subtasks),
      updateTask: (id, patch) => {
        const { owner_id: _owner, ...fields } = patch;
        save("save your changes", { type: "updateTask", id, patch: fields }, () =>
          updateTaskRemote({ data: { id, patch: fields } }),
        );
      },
      deleteTask: (id) => save("delete the task", { type: "deleteTask", id }, () => deleteTaskRemote({ data: { id } })),
      addSubtasks: (taskId, titles) => {
        const items = titles.map((title) => ({ id: newId(), title }));
        save("add the steps", { type: "addSubtasks", task_id: taskId, items }, () =>
          addSubtasksRemote({ data: { task_id: taskId, items } }),
        );
      },
      toggleSubtask: (id) => {
        const current = stateRef.current.subtasks.find((s) => s.id === id);
        if (!current) return;
        const completed = !current.completed;
        save("update the step", { type: "toggleSubtask", id }, () => updateSubtaskRemote({ data: { id, completed } }));
      },
      renameSubtask: (id, title) =>
        save("rename the step", { type: "renameSubtask", id, title }, () => updateSubtaskRemote({ data: { id, title } })),
      deleteSubtask: (id) =>
        save("delete the step", { type: "deleteSubtask", id }, () => deleteSubtaskRemote({ data: { id } })),
      moveSubtask: (id, direction) => {
        const action: TasksAction = { type: "moveSubtask", id, direction };
        const before = stateRef.current;
        const target = before.subtasks.find((s) => s.id === id);
        const after = tasksReducer(before, action);
        if (!target || after === before) return;
        const ids = after.subtasks
          .filter((s) => s.task_id === target.task_id)
          .sort((a, b) => a.sequence - b.sequence)
          .map((s) => s.id);
        save("reorder the steps", action, () => reorderSubtasksRemote({ data: { task_id: target.task_id, ids } }));
      },
      resetToSample: () => {
        setPending((n) => n + 1);
        const run = queue.current.then(async () => {
          await loadSampleRemote();
          await refresh();
        });
        queue.current = run.catch(() => undefined).finally(() => setPending((n) => n - 1));
        return run;
      },
    };
  }, [
    phase,
    load,
    pending,
    state,
    getTask,
    subtasksFor,
    save,
    refresh,
    userId,
    createTaskRemote,
    updateTaskRemote,
    deleteTaskRemote,
    addSubtasksRemote,
    updateSubtaskRemote,
    deleteSubtaskRemote,
    reorderSubtasksRemote,
    loadSampleRemote,
  ]);

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error("useTasks must be used inside <TasksProvider>");
  return ctx;
}
