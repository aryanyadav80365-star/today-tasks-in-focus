import { useState } from "react";
import { addDays, format } from "date-fns";
import { CalendarDays, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const DEFAULT_TIME = "17:00";

function withTime(day: Date, time: string) {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h ?? 17, m ?? 0, 0, 0);
  return d;
}

export function DueDatePicker({
  id,
  value,
  onChange,
  className,
}: {
  id?: string;
  value: string | null;
  onChange: (value: string | null) => void;
  className?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(value) : null;
  const time = date ? format(date, "HH:mm") : DEFAULT_TIME;

  const setDay = (day: Date) => onChange(withTime(day, time).toISOString());
  const quick = [
    { label: "Today", days: 0 },
    { label: "Tomorrow", days: 1 },
    { label: "In 3 days", days: 3 },
    { label: "Next week", days: 7 },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            "focus-ring flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors hover:bg-accent/60",
            !date && "text-muted-foreground",
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            {date ? format(date, "EEE d MMM yyyy · h:mm a") : "Set a due date"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <div className="flex flex-wrap gap-1.5 border-b p-3">
          {quick.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setDay(addDays(new Date(), q.days))}
              className="focus-ring rounded-full border bg-card px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-accent"
            >
              {q.label}
            </button>
          ))}
        </div>
        <Calendar
          mode="single"
          {...(date ? { selected: date, defaultMonth: date } : {})}
          onSelect={(day) => {
            if (day) setDay(day);
          }}
        />
        <div className="flex items-center justify-between gap-3 border-t p-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Time
            <input
              type="time"
              value={time}
              disabled={!date}
              onChange={(e) => {
                if (date && e.target.value) onChange(withTime(date, e.target.value).toISOString());
              }}
              className="focus-ring h-8 rounded-md border border-input bg-card px-2 font-mono text-xs text-foreground disabled:opacity-50"
            />
          </label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!date}
              onClick={() => onChange(null)}
              className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <X className="size-3" aria-hidden /> Clear
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="focus-ring rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Done
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
