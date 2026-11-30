import { useState } from "react";
import { Link, Navigate, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DustField } from "@/components/dust-field";
import { signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({ component: Login });

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.6 12.23c0-.74-.06-1.45-.18-2.13H12v4.04h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.43Z"
      />
      <path
        fill="currentColor"
        d="M12 22c2.7 0 4.96-.9 6.62-2.34l-3.23-2.5c-.9.6-2.05.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.58A10 10 0 0 0 12 22Z"
      />
      <path
        fill="currentColor"
        d="M6.4 13.99A6 6 0 0 1 6.08 12c0-.69.12-1.36.32-1.99V7.43H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.57l3.34-2.58Z"
      />
      <path
        fill="currentColor"
        d="M12 5.88c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.9 14.7 2 12 2 7.96 2 4.47 4.31 3.06 7.43l3.34 2.58C7.19 7.64 9.4 5.88 12 5.88Z"
      />
    </svg>
  );
}

function Login() {
  const { user, isPending } = useCurrentUserState();
  const [busy, setBusy] = useState<"in" | "up" | null>(null);

  async function google(kind: "in" | "up") {
    if (busy) return;
    setBusy(kind);
    try {
      await signIn("grok-google", { callbackURL: "/", errorCallbackURL: "/login" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-in failed.";
      toast.error(message);
      setBusy(null);
    }
  }

  if (isPending) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background px-6">
        <div className="h-12 w-full max-w-sm rounded-full bg-secondary" aria-hidden="true" />
      </main>
    );
  }

  if (user) {
    return <Navigate to="/" />;
  }

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-background px-6 text-foreground">
      <DustField />
      <div className="relative z-10 w-full max-w-sm space-y-6">
        <div className="space-y-2">
          <p className="text-sm text-muted">Lantern Yoru</p>
          <h1 className="font-display text-4xl leading-none">Your night</h1>
          <p className="text-sm leading-relaxed text-muted text-pretty">
            Google opens a real account. First time is sign-up. Next time is sign-in. Same button either way.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void google("in")}
            className={cn(
              "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95 disabled:opacity-50",
            )}
          >
            <GoogleMark />
            {busy === "in" ? "Opening Google…" : "Sign in with Google"}
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void google("up")}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-secondary text-sm font-medium text-foreground transition-[transform,opacity] duration-[var(--motion-quick)] ease-[var(--ease-out)] hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            <GoogleMark />
            {busy === "up" ? "Opening Google…" : "Create account with Google"}
          </button>
        </div>
        <p className="text-xs leading-relaxed text-subtle text-pretty">
          Google sends you back here signed in. No password. Your chats stay on this device until you are in.
        </p>
        <Link to="/" className="inline-block text-sm text-muted underline-offset-4 hover:text-foreground hover:underline">
          Stay a guest
        </Link>
      </div>
    </main>
  );
}
