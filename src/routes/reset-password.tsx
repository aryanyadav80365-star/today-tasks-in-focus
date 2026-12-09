import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { BrandMark } from "@/components/tasks/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — AI Task Management Assistant" },
      { name: "description", content: "Set a new password for your account." },
      { property: "og:title", content: "Choose a new password — AI Task Management Assistant" },
      { property: "og:description", content: "Set a new password for your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  // The emailed link carries type=recovery and signs the browser in for this one change.
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const fromRecoveryLink = window.location.hash.includes("type=recovery");
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setState(data.session || fromRecoveryLink ? "ready" : "invalid");
    });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Use at least 8 characters for the password.");
    if (password.length > 72) return setError("Keep the password under 72 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) return setError(err.message);
      toast.success("Password updated");
      await navigate({ to: "/board", replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2.5">
          <BrandMark className="size-8" />
          <span className="font-display text-xl leading-none">Task Assistant</span>
        </div>
        <p className="eyebrow">Account help</p>
        <h1 className="mt-2 font-display text-4xl">Choose a new password</h1>

        {state === "checking" ? (
          <div className="mt-8 h-40 animate-pulse rounded-2xl bg-muted" role="status" aria-label="Checking your reset link" />
        ) : null}

        {state === "invalid" ? (
          <div className="mt-6">
            <p className="text-sm text-muted-foreground">
              This reset link is missing or has expired. Ask for a new one from the sign-in page.
            </p>
            <Link
              to="/auth"
              className="focus-ring mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
            >
              Back to sign in
            </Link>
          </div>
        ) : null}

        {state === "ready" ? (
          <form onSubmit={(e) => void submit(e)} noValidate className="mt-8 space-y-4">
            <div>
              <label htmlFor="new-password" className="text-sm font-medium">New password</label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                maxLength={72}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 h-11 rounded-lg bg-card"
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="text-sm font-medium">Repeat it</label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                maxLength={72}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-2 h-11 rounded-lg bg-card"
              />
            </div>
            {error ? (
              <p role="alert" className="rounded-lg border border-urgent/30 bg-urgent/10 px-3 py-2 text-sm text-urgent">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg">
              {busy ? "Saving…" : "Save new password"}
            </Button>
          </form>
        ) : null}
      </div>
    </main>
  );
}
