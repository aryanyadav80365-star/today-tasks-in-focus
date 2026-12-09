import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatMinutes, type Breakdown } from "@/lib/tasks/ai-breakdown";
import { suggestSteps } from "@/lib/tasks/tasks.functions";
import { SUBTASK_MAX } from "@/lib/tasks/validation";
import { cn } from "@/lib/utils";

interface Draft {
  id: number;
  title: string;
  minutes: number;
  selected: boolean;
}

const THINKING = ["Reading the task…", "Finding where it naturally splits…", "Sizing each step so it fits one sitting…"];

export function AiBreakdown({
  title,
  description,
  existingTitles,
  onAccept,
  acceptVerb = "Add",
}: {
  title: string;
  description: string;
  existingTitles: string[];
  onAccept: (titles: string[]) => void;
  acceptVerb?: string;
}) {
  const [phase, setPhase] = useState<"idle" | "thinking" | "ready">("idle");
  const [stage, setStage] = useState(0);
  const [variant, setVariant] = useState(0);
  const [plan, setPlan] = useState<Breakdown | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const timers = useRef<number[]>([]);
  const runId = useRef(0);
  const suggest = useServerFn(suggestSteps);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(
    () => () => {
      clearTimers();
      runId.current += 1;
    },
    [],
  );

  const hasTitle = title.trim().length > 0;

  const run = (nextVariant: number) => {
    clearTimers();
    setVariant(nextVariant);
    setPhase("thinking");
    setStage(0);
    timers.current.push(window.setTimeout(() => setStage(1), 480));
    timers.current.push(window.setTimeout(() => setStage(2), 960));
    // The request runs on the server (the AI key never reaches the browser). A newer run or a
    // dismiss makes this answer stale, so it is dropped.
    const id = ++runId.current;
    suggest({ data: { title, description, variant: nextVariant, existingTitles } }).then(
      (result) => {
        if (runId.current !== id) return;
        clearTimers();
        setPlan(result);
        setDrafts(result.steps.map((s, i) => ({ id: i, title: s.title, minutes: s.minutes, selected: true })));
        setPhase("ready");
      },
      () => {
        if (runId.current !== id) return;
        clearTimers();
        setPhase("idle");
        toast.error("Couldn't get suggestions", { description: "Please try again in a moment." });
      },
    );
  };

  const dismiss = () => {
    runId.current += 1;
    clearTimers();
    setPhase("idle");
    setPlan(null);
    setDrafts([]);
  };

  const chosen = drafts.filter((d) => d.selected && d.title.trim().length > 0);
  const totalMinutes = chosen.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <section
      aria-label="AI step suggestions"
      className="relative overflow-hidden rounded-2xl border border-primary/15 bg-linear-to-br from-lime/25 via-card to-card p-5 shadow-card"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-lime/40 blur-3xl" aria-hidden />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-lime">
            <Sparkles className="size-4" aria-hidden />
          </span>
          <h3 className="font-display text-2xl leading-none">Break it into small steps</h3>
          <span
            className="ml-auto rounded-full border border-primary/20 bg-card px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
            title={
              plan?.source === "mock"
                ? "The AI service wasn't available, so these are built-in sample suggestions."
                : "Suggestions come from an AI model on the server. You review every step before it is added."
            }
          >
            {plan?.source === "mock" ? "Mock mode · sample suggestions" : plan ? "AI generated" : "AI assisted"}
          </span>
        </div>

        {phase === "idle" ? (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-md text-sm text-muted-foreground">
              Get a suggested plan of small, checkable steps. You review every step before anything is added.
              {!hasTitle ? <span className="mt-1 block font-medium text-foreground/80">Add a task title first.</span> : null}
            </p>
            <Button type="button" onClick={() => run(variant)} disabled={!hasTitle} className="h-10 shrink-0 rounded-lg">
              <Sparkles aria-hidden /> Suggest steps
            </Button>
          </div>
        ) : null}

        {phase === "thinking" ? (
          <div className="mt-4 space-y-2.5" role="status" aria-live="polite">
            {THINKING.map((line, i) => (
              <div
                key={line}
                className={cn(
                  "flex items-center gap-2.5 text-sm transition-opacity duration-300",
                  i > stage ? "opacity-0" : i < stage ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {i < stage ? (
                  <Check className="size-4 text-primary" aria-hidden />
                ) : (
                  <span className="flex w-4 justify-center gap-0.5" aria-hidden>
                    <span className="size-1 animate-pulse-dot rounded-full bg-primary" />
                    <span className="size-1 animate-pulse-dot rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="size-1 animate-pulse-dot rounded-full bg-primary [animation-delay:300ms]" />
                  </span>
                )}
                {line}
              </div>
            ))}
            <div className="space-y-2 pt-2" aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-muted/80" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
          </div>
        ) : null}

        {phase === "ready" && plan ? (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              <span className="font-medium text-foreground">
                {plan.kind} · {plan.angle}.
              </span>{" "}
              {plan.summary}
            </p>

            {drafts.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed bg-card/70 p-4 text-sm text-muted-foreground">
                Nothing new to suggest — this task already has these steps. Try another angle.
              </p>
            ) : (
              <ol className="mt-4 space-y-2">
                {drafts.map((d, i) => (
                  <li
                    key={d.id}
                    className={cn(
                      "grid animate-rise grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-card px-3 py-2 transition-opacity",
                      !d.selected && "opacity-55",
                    )}
                    style={{ animationDelay: `${i * 70}ms` }}
                  >
                    <Checkbox
                      checked={d.selected}
                      onCheckedChange={(v) =>
                        setDrafts((list) => list.map((x) => (x.id === d.id ? { ...x, selected: v === true } : x)))
                      }
                      aria-label={`Include step ${i + 1}`}
                    />
                    <div className="min-w-0">
                      <input
                        value={d.title}
                        maxLength={SUBTASK_MAX}
                        onChange={(e) =>
                          setDrafts((list) => list.map((x) => (x.id === d.id ? { ...x, title: e.target.value } : x)))
                        }
                        aria-label={`Suggested step ${i + 1}`}
                        className="focus-ring w-full truncate rounded-sm bg-transparent text-sm font-medium"
                      />
                      <span className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                        <Clock className="size-3" aria-hidden /> about {formatMinutes(d.minutes)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrafts((list) => list.filter((x) => x.id !== d.id))}
                      aria-label={`Remove suggested step ${i + 1}`}
                      className="focus-ring inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="button"
                disabled={chosen.length === 0}
                onClick={() => {
                  onAccept(chosen.map((d) => d.title.trim()));
                  dismiss();
                }}
                className="h-10 rounded-lg"
              >
                <Check aria-hidden /> {acceptVerb} {chosen.length} {chosen.length === 1 ? "step" : "steps"}
              </Button>
              <Button type="button" variant="outline" onClick={() => run(variant + 1)} className="h-10 rounded-lg bg-card">
                <RefreshCw aria-hidden /> Try another angle
              </Button>
              <Button type="button" variant="ghost" onClick={dismiss} className="h-10 rounded-lg">
                Dismiss
              </Button>
              {chosen.length > 0 ? (
                <span className="font-mono text-[11px] text-muted-foreground sm:ml-auto">
                  ≈ {formatMinutes(totalMinutes)} in total
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
