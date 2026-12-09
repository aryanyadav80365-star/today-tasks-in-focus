import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { CheckCircle2, ListChecks, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BrandMark } from "@/components/tasks/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — AI Task Management Assistant" },
      { name: "description", content: "Sign in to see your tasks, deadlines and next steps." },
      { property: "og:title", content: "Sign in — AI Task Management Assistant" },
      { property: "og:description", content: "Sign in to see your tasks, deadlines and next steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const emailSchema = z.string().trim().email({ message: "Enter a valid email address." }).max(255);
const passwordSchema = z
  .string()
  .min(8, { message: "Use at least 8 characters for the password." })
  .max(72, { message: "Keep the password under 72 characters." });

const COPY: Record<Mode, { title: string; lead: string; submit: string }> = {
  signin: { title: "Welcome back", lead: "Sign in to pick up where you left off.", submit: "Sign in" },
  signup: { title: "Create your account", lead: "Your tasks are private to your account.", submit: "Create account" },
  forgot: { title: "Reset your password", lead: "We'll email you a link to choose a new one.", submit: "Send reset link" },
};

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const providerButton =
  "h-11 w-full gap-2.5 rounded-lg border border-[#747775] bg-white text-sm font-medium text-[#1F1F1F] hover:bg-white/90";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in (or just back from Google / Lovable): go straight to the board.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/board", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) return setError(parsedEmail.error.issues[0]?.message ?? "Enter a valid email address.");
    if (mode !== "forgot") {
      const parsedPassword = passwordSchema.safeParse(password);
      if (!parsedPassword.success) return setError(parsedPassword.error.issues[0]?.message ?? "Enter a password.");
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email: parsedEmail.data, password });
        if (err) return setError(err.message);
        toast.success("Signed in");
        await navigate({ to: "/board", replace: true });
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (err) return setError(err.message);
        if (data.session) {
          toast.success("Account created");
          await navigate({ to: "/board", replace: true });
        } else {
          setNotice("Check your email and open the confirmation link to finish creating your account.");
        }
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) return setError(err.message);
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } finally {
      setBusy(false);
    }
  };

  const oauth = async (provider: "google" | "lovable") => {
    setError(null);
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) return setError("That sign-in didn't complete. Please try again.");
      if (result.redirected) return;
      await navigate({ to: "/board", replace: true });
    } finally {
      setBusy(false);
    }
  };

  const copy = COPY[mode];

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-96 rounded-full bg-lime/20 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-3">
          <BrandMark />
          <span className="font-display text-[22px] leading-none">Task Assistant</span>
        </div>
        <div className="relative my-auto max-w-md">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">AI task management</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.05]">Big assignments, one small step at a time.</h2>
          <ul className="mt-10 space-y-4 text-sm text-sidebar-foreground/80">
            <li className="flex items-center gap-3">
              <ListChecks className="size-4 text-lime" aria-hidden /> Tasks with due dates, priority and status
            </li>
            <li className="flex items-center gap-3">
              <Sparkles className="size-4 text-lime" aria-hidden /> AI suggestions you review before adding
            </li>
            <li className="flex items-center gap-3">
              <Lock className="size-4 text-lime" aria-hidden /> Only you can see and change your tasks
            </li>
          </ul>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandMark className="size-8" />
            <span className="font-display text-xl leading-none">Task Assistant</span>
          </div>
          <p className="eyebrow">{mode === "signup" ? "New here" : mode === "forgot" ? "Account help" : "Sign in"}</p>
          <h1 className="mt-2 font-display text-4xl">{copy.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{copy.lead}</p>

          {mode !== "forgot" ? (
            <>
              <div className="mt-8 space-y-2.5">
                <Button type="button" variant="outline" disabled={busy} onClick={() => void oauth("google")} className={providerButton}>
                  <GoogleLogo /> Continue with Google
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void oauth("lovable")} className={providerButton}>
                  <LovableMark className="size-[18px]!" /> Continue with Lovable
                </Button>
              </div>
              <div className="my-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
              </div>
            </>
          ) : (
            <div className="mt-8" />
          )}

          <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="text-sm font-medium">Email</label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                maxLength={255}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 h-11 rounded-lg bg-card"
              />
            </div>
            {mode !== "forgot" ? (
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="auth-password" className="text-sm font-medium">Password</label>
                  {mode === "signin" ? (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="focus-ring rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <Input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  maxLength={72}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 h-11 rounded-lg bg-card"
                />
                {mode === "signup" ? <p className="mt-1.5 text-xs text-muted-foreground">At least 8 characters.</p> : null}
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="rounded-lg border border-urgent/30 bg-urgent/10 px-3 py-2 text-sm text-urgent">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="flex items-start gap-2 rounded-lg border border-primary/20 bg-lime/25 px-3 py-2 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {notice}
              </p>
            ) : null}

            <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg">
              {busy ? "One moment…" : copy.submit}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "No account yet? " : mode === "signup" ? "Already have an account? " : "Remembered it? "}
            <button
              type="button"
              onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
              className="focus-ring rounded-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              {mode === "signin" ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
