import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/tasks/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { setSignedInMember } from "@/lib/tasks/constants";
import { TasksProvider } from "@/lib/tasks/store";

// Everything under this layout needs a signed-in user. The session lives in the browser, so the
// gate runs client-side only (ssr: false); the server functions re-check the user on every call.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const email = data.user.email ?? "";
    const meta = data.user.user_metadata;
    const fullName: unknown = meta["full_name"] ?? meta["name"];
    const name = typeof fullName === "string" && fullName.trim() ? fullName.trim() : email.split("@")[0] || "You";
    const user = { id: data.user.id, email, name };
    setSignedInMember(user);
    return { user };
  },
  component: SignedInLayout,
});

function SignedInLayout() {
  const { user } = Route.useRouteContext();
  return (
    <TasksProvider userId={user.id}>
      <AppShell email={user.email}>
        <Outlet />
      </AppShell>
    </TasksProvider>
  );
}
