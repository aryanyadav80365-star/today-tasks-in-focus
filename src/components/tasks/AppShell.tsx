import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutGrid, LogOut, Plus, RotateCcw, Sun } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { CURRENT_USER_ID, MEMBERS } from "@/lib/tasks/constants";
import { useTasks } from "@/lib/tasks/store";
import { BrandMark, MemberAvatar } from "./bits";

const navLink =
  "focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-foreground";

const tabLink =
  "focus-ring flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary";

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading your tasks">
      <div className="h-3 w-32 rounded-full bg-muted" />
      <div className="h-11 w-72 max-w-full rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="h-96 rounded-2xl bg-muted" />
    </div>
  );
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center" role="alert">
      <p className="eyebrow">Connection problem</p>
      <h1 className="mt-3 font-display text-4xl">Your tasks didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Check your connection and try again. Nothing has been lost.</p>
      <button
        type="button"
        onClick={onRetry}
        className="focus-ring mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
      >
        <RotateCcw className="size-4" aria-hidden /> Try again
      </button>
    </div>
  );
}

/** Asks before replacing the account's tasks with the sample set. */
function SampleDataDialog({ onConfirm, children }: { onConfirm: () => void; children: ReactNode }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Load the sample tasks?</AlertDialogTitle>
          <AlertDialogDescription>
            This replaces every task and step in your account with the 12 sample tasks. It can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Replace my tasks</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const { ready, loadFailed, reload, saving, tasks, resetToSample } = useTasks();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const openCount = (ownerId: string) => tasks.filter((t) => t.owner_id === ownerId && t.status !== "done").length;

  const restore = () => {
    toast.promise(resetToSample(), {
      loading: "Loading sample tasks…",
      success: "Sample data restored",
      error: "Couldn't load the sample tasks. Please try again.",
    });
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen lg:pl-[272px]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col bg-sidebar p-4 text-sidebar-foreground lg:flex">
        <Link to="/board" className="focus-ring flex items-center gap-3 rounded-xl px-2 py-2" aria-label="AI Task Management Assistant — Task Board">
          <BrandMark />
          <span className="min-w-0">
            <span className="block font-display text-[22px] leading-none">Task Assistant</span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">AI task management</span>
          </span>
        </Link>

        <Link
          to="/tasks/new"
          className="focus-ring mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-lime text-sm font-semibold text-lime-foreground transition-transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <Plus className="size-4" aria-hidden /> New task
        </Link>

        <nav className="mt-6 space-y-1" aria-label="Main">
          <Link to="/board" activeOptions={{ exact: true }} className={navLink}>
            <LayoutGrid className="size-4" aria-hidden /> Task Board
          </Link>
          <Link to="/today" className={navLink}>
            <Sun className="size-4" aria-hidden /> Today Focus
          </Link>
          <Link to="/tasks/new" className={navLink}>
            <Plus className="size-4" aria-hidden /> New Task
          </Link>
        </nav>

        <div className="mt-8">
          <p className="px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">Team · open tasks</p>
          <ul className="mt-2 space-y-0.5">
            {MEMBERS.map((m) => (
              <li key={m.id}>
                <Link
                  to="/board"
                  search={{ owner: m.id }}
                  className="focus-ring grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
                >
                  <MemberAvatar ownerId={m.id} size="sm" className="ring-sidebar" />
                  <span className="truncate">{m.id === CURRENT_USER_ID ? `${m.name} (you)` : m.name}</span>
                  <span className="font-mono text-xs text-ink-muted">{ready ? openCount(m.id) : "–"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto space-y-3">
          <div className="rounded-xl border border-sidebar-border p-3 text-xs leading-relaxed text-ink-muted">
            <span className="block">Signed in as</span>
            <span className="block truncate font-medium text-sidebar-foreground" title={email}>{email}</span>
            <span className="mt-1 block">Your tasks are saved to your account and visible only to you.</span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.16em]" role="status">
              {saving ? "Saving…" : "All changes saved"}
            </span>
            <SampleDataDialog onConfirm={restore}>
              <button
                type="button"
                className="focus-ring mt-2 flex items-center gap-1.5 rounded-md font-medium text-sidebar-foreground underline-offset-4 hover:underline"
              >
                <RotateCcw className="size-3.5" aria-hidden /> Restore sample data
              </button>
            </SampleDataDialog>
            <button
              type="button"
              onClick={() => void signOut()}
              className="focus-ring mt-2 flex items-center gap-1.5 rounded-md font-medium text-sidebar-foreground underline-offset-4 hover:underline"
            >
              <LogOut className="size-3.5" aria-hidden /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link to="/board" className="focus-ring flex min-w-0 items-center gap-2.5 rounded-lg" aria-label="AI Task Management Assistant — Task Board">
          <BrandMark className="size-8 shrink-0" />
          <span className="truncate font-display text-xl leading-none">Task Assistant</span>
        </Link>
        <SampleDataDialog onConfirm={restore}>
          <button
            type="button"
            aria-label="Restore sample data"
            className="focus-ring inline-flex size-9 items-center justify-center rounded-lg border bg-card text-muted-foreground"
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
        </SampleDataDialog>
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="Sign out"
          className="focus-ring inline-flex size-9 items-center justify-center rounded-lg border bg-card text-muted-foreground"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-10">
        {ready ? children : loadFailed ? <LoadFailed onRetry={reload} /> : <PageSkeleton />}
      </main>

      {/* Mobile tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-3 z-30 flex items-center gap-1 rounded-2xl border bg-card/95 p-1.5 shadow-lift backdrop-blur-md lg:hidden"
      >
        <Link to="/board" activeOptions={{ exact: true }} className={tabLink}>
          <LayoutGrid className="size-5" aria-hidden /> Board
        </Link>
        <Link
          to="/tasks/new"
          aria-label="New task"
          className="focus-ring flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" aria-hidden /> New
        </Link>
        <Link to="/today" className={tabLink}>
          <Sun className="size-5" aria-hidden /> Today
        </Link>
      </nav>
    </div>
  );
}
