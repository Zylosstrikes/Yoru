import { useState, useSyncExternalStore } from "react";
import { Link } from "@tanstack/react-router";
import { signOut } from "@/lib/auth/client";
import { hasGateSessionMarker } from "@/lib/auth/gate-session-marker";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useCreatorStore } from "@/lib/creator-store";
import { cn } from "@/lib/utils";

const subscribeToNothing = () => () => {};
const noGateSessionOnServer = () => false;

export function AuthSlot({ className }: { className?: string }) {
  const { user, isPending } = useCurrentUserState();
  const adminId = useCreatorStore((s) => s.adminId);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const gateSession = useSyncExternalStore(
    subscribeToNothing,
    hasGateSessionMarker,
    noGateSessionOnServer,
  );

  if (isPending) {
    return (
      <div
        className={cn("size-11 shrink-0 rounded-full bg-secondary", className)}
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    return (
      <Link
        to="/login"
        className={cn(
          "inline-flex h-11 shrink-0 items-center rounded-full bg-secondary px-3.5 text-sm font-medium text-foreground",
          className,
        )}
      >
        Sign in
      </Link>
    );
  }

  const label = user.displayName ?? user.primaryEmail ?? "Account";
  const canSignOut = !gateSession;
  const admin = adminId === user.id;

  return (
    <div className={cn("relative shrink-0", className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          if (!canSignOut) return;
          setOpen((value) => !value);
        }}
        className="size-11 overflow-hidden rounded-full bg-secondary"
      >
        {user.profileImageUrl ? (
          <img src={user.profileImageUrl} alt="" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center text-sm font-medium">
            {label.charAt(0).toUpperCase()}
          </span>
        )}
      </button>
      {open && canSignOut ? (
        <div className="fixed top-14 right-3 z-30 min-w-36 overflow-hidden rounded-lg bg-card py-1 shadow-[var(--shadow-border)]">
          <p className="truncate px-3 py-1.5 text-xs text-muted">{label}</p>
          {admin ? <p className="px-3 pb-1 text-xs font-medium text-blush">Creator · Admin</p> : null}
          <button
            type="button"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOut().catch(() => setSigningOut(false));
            }}
            className="flex h-10 w-full items-center px-3 text-left text-sm hover:bg-secondary disabled:opacity-50"
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
