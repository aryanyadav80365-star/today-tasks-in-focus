import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MEMBERS, PRIORITIES, STATUSES, isStatus } from "@/lib/tasks/constants";
import type { TaskInput } from "@/lib/tasks/types";
import { DESCRIPTION_MAX, TITLE_MAX, validateTaskInput, type TaskFieldErrors } from "@/lib/tasks/validation";
import { cn } from "@/lib/utils";
import { DueDatePicker } from "./DueDatePicker";

const fieldClass =
  "focus-ring w-full rounded-lg border border-input bg-card px-3 text-sm shadow-xs transition-colors placeholder:text-muted-foreground/70 hover:border-primary/30";

export function TaskForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  onValuesChange,
  extra,
}: {
  initial: TaskInput;
  submitLabel: string;
  onSubmit: (input: TaskInput) => void;
  onCancel?: (() => void) | undefined;
  onValuesChange?: ((values: TaskInput) => void) | undefined;
  /** Extra form content shown above the buttons, such as the step planner. */
  extra?: ReactNode;
}) {
  const uid = useId();
  const [values, setValues] = useState<TaskInput>(initial);
  const [errors, setErrors] = useState<TaskFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [shake, setShake] = useState(0);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onValuesChange?.(values);
  }, [values, onValuesChange]);

  const set = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) {
      const result = validateTaskInput(next);
      setErrors(result.ok ? {} : result.errors);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const result = validateTaskInput(values);
    if (!result.ok) {
      setErrors(result.errors);
      setShake((n) => n + 1);
      if (result.errors.title) titleRef.current?.focus();
      return;
    }
    setErrors({});
    onSubmit(result.data);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${uid}-title`} className="text-sm font-medium">
            Task title <span className="text-urgent" aria-hidden>*</span>
          </label>
          <span className={cn("font-mono text-[11px] text-muted-foreground", values.title.length > TITLE_MAX && "text-urgent")}>
            {values.title.length}/{TITLE_MAX}
          </span>
        </div>
        <input
          key={shake}
          ref={titleRef}
          id={`${uid}-title`}
          name="title"
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="e.g. Research paper on renewable energy storage"
          autoComplete="off"
          required
          aria-required
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${uid}-title-error` : undefined}
          className={cn(
            fieldClass,
            "mt-2 h-12 font-display text-xl",
            errors.title && "animate-shake border-urgent bg-urgent/5 hover:border-urgent",
          )}
        />
        {errors.title ? (
          <p id={`${uid}-title-error`} role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-urgent">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            {errors.title}
          </p>
        ) : null}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={`${uid}-description`} className="text-sm font-medium">
            Description
          </label>
          <span className="text-[11px] text-muted-foreground">Optional — helps the step suggestions</span>
        </div>
        <textarea
          id={`${uid}-description`}
          name="description"
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          rows={4}
          maxLength={DESCRIPTION_MAX + 200}
          placeholder="What needs to be handed in? Any word counts, formats or people involved?"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${uid}-description-error` : undefined}
          className={cn(fieldClass, "mt-2 resize-y py-2.5 leading-relaxed", errors.description && "border-urgent")}
        />
        {errors.description ? (
          <p id={`${uid}-description-error`} role="alert" className="mt-2 text-sm font-medium text-urgent">
            {errors.description}
          </p>
        ) : null}
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Priority</legend>
        <div role="radiogroup" aria-label="Priority" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[...PRIORITIES].reverse().map((p) => {
            const active = values.priority === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set("priority", p.id)}
                className={cn(
                  "focus-ring flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-all",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-card"
                    : "border-input bg-card text-foreground/80 hover:border-primary/40 hover:bg-accent/60",
                )}
              >
                <span className={cn("size-2 rounded-full", active ? "bg-lime" : p.dot)} aria-hidden />
                {p.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}-due`} className="text-sm font-medium">
            Due date
          </label>
          <DueDatePicker id={`${uid}-due`} value={values.due_at} onChange={(v) => set("due_at", v)} className="mt-2" />
        </div>
        <div>
          <label htmlFor={`${uid}-status`} className="text-sm font-medium">
            Status
          </label>
          <Select
            value={values.status}
            onValueChange={(v) => {
              if (isStatus(v)) set("status", v);
            }}
          >
            <SelectTrigger id={`${uid}-status`} className="mt-2 h-10 rounded-lg bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label htmlFor={`${uid}-owner`} className="text-sm font-medium">
            Owner
          </label>
          <Select value={values.owner_id} onValueChange={(v) => set("owner_id", v)}>
            <SelectTrigger id={`${uid}-owner`} className="mt-2 h-10 rounded-lg bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEMBERS.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {extra}

      <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} className="h-10 rounded-lg">
            Cancel
          </Button>
        ) : null}
        <Button type="submit" className="h-10 rounded-lg px-6">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
