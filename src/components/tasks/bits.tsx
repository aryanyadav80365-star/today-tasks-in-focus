import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2 } from "lucide-react";
import { memberById, priorityMeta, statusMeta } from "@/lib/tasks/constants";
import { dueInfo, type DueTone } from "@/lib/tasks/format";
import type { Priority, Status } from "@/lib/tasks/types";
import { cn } from "@/lib/utils";

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string | undefined }) {
  const meta = priorityMeta(priority);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wide",
        meta.badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: Status; className?: string | undefined }) {
  const meta = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground/80",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}

const DUE_TONES: Record<DueTone, string> = {
  overdue: "bg-urgent/10 text-urgent",
  today: "bg-lime/55 text-lime-foreground",
  soon: "bg-high/12 text-high",
  later: "bg-muted text-muted-foreground",
  none: "bg-transparent text-muted-foreground/80 border border-dashed",
  done: "bg-muted text-muted-foreground line-through decoration-muted-foreground/40",
};

export function DueChip({
  dueAt,
  now,
  done = false,
  className,
}: {
  dueAt: string | null;
  now: Date;
  done?: boolean;
  className?: string | undefined;
}) {
  const info = dueInfo(dueAt, now, done);
  const Icon =
    info.tone === "overdue" ? AlertTriangle : info.tone === "done" ? CheckCircle2 : info.tone === "today" ? CalendarClock : CalendarDays;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium",
        DUE_TONES[info.tone],
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {info.label}
    </span>
  );
}

export function MemberAvatar({
  ownerId,
  size = "md",
  className,
}: {
  ownerId: string;
  size?: "sm" | "md" | "lg";
  className?: string | undefined;
}) {
  const member = memberById(ownerId);
  const sizes = { sm: "size-6 text-[10px]", md: "size-7 text-[11px]", lg: "size-9 text-xs" };
  return (
    <span
      title={member?.name ?? "Unassigned"}
      aria-label={member ? `Owner: ${member.name}` : "Unassigned"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-card",
        sizes[size],
        member?.tone ?? "bg-muted text-muted-foreground",
        className,
      )}
    >
      {member?.initials ?? "?"}
    </span>
  );
}

export function ProgressBar({
  pct,
  label,
  className,
  tone = "bg-primary",
}: {
  pct: number;
  label: string;
  className?: string | undefined;
  tone?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", tone)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ProgressRing({
  pct,
  size = 120,
  stroke = 10,
  label,
  trackClass = "stroke-muted",
  barClass = "stroke-primary",
  children,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  label: string;
  trackClass?: string;
  barClass?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={trackClass} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (Math.min(100, Math.max(0, pct)) / 100) * c}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out", barClass)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lead,
  actions,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl">{title}</h1>
        {lead ? <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-[15px]">{lead}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function BrandMark({ className }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden>
      <rect width="64" height="64" rx="16" className="fill-lime" />
      <rect x="14" y="16" width="36" height="8" rx="4" className="fill-lime-foreground" opacity=".25" />
      <rect x="14" y="28" width="28" height="8" rx="4" className="fill-lime-foreground" opacity=".5" />
      <path
        d="M16 46l7 7 15-16"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-lime-foreground"
      />
    </svg>
  );
}
