import { createFileRoute, redirect } from "@tanstack/react-router";

// The Task Board lives at /board, behind sign-in. / only forwards there.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/board" });
  },
});
